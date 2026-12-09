import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  getRedirectResult,
  isSignInWithEmailLink,
  linkWithCredential,
  OAuthProvider,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  linkWithPopup,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import type { UserProfile } from '@/domain/types'
import { getDb, getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { needsGoogleAuthBridge, startGoogleAuthBridge } from '@/lib/authBridge'
import { requestGoogleAccessToken } from '@/lib/googleIdentity'
import { withAuthLock } from '@/lib/authLock'
import { track } from '@/lib/analytics'
import { reportSignupEvent } from '@/lib/businessFunnel'
import { googleBridgeReturnUrl, pendingAuthTrackProps } from '@/lib/pendingAuthAction'
import { nativeGoogleSignIn } from '@/lib/googleSignInBridge'
import { communityService } from '@/services/CommunityService'
import { applyPremiumAllowlist } from '@/lib/premiumAllowlist'
import { utcMonthKey } from '@/lib/freemium'
import { Capacitor } from '@capacitor/core'
import { googleOAuthClientId } from '@/lib/googleIdentity'

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
googleProvider.addScope('email')
googleProvider.addScope('profile')

function trackSignupCompleted(method: string) {
  const pending = pendingAuthTrackProps()
  track('signup_completed', { method, ...pending })
  // Server-side funnel fact (only counted once, and only for brand-new profiles).
  reportSignupEvent(method, pending.from)
}

/** Popup + COOP is unreliable on phones / in-app browsers. Prefer redirect there. */
export function prefersGoogleRedirect(): boolean {
  if (typeof window === 'undefined') return false
  const ua = navigator.userAgent || ''
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua)
  const inApp = /Instagram|FBAN|FBAV|Line\/|WhatsApp|Twitter/i.test(ua)
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)
  return mobile || inApp || coarse
}

/** Consume Firebase redirect result at most once per page load (React remounts). */
let redirectCompletion: Promise<User | null> | null = null

const EMAIL_LINK_STORAGE = 'pm_email_link'

function errorCode(error: unknown): string {
  return typeof error === 'object' && error && 'code' in error ? String((error as { code?: string }).code || '') : ''
}

function microsoftProvider(): OAuthProvider {
  const provider = new OAuthProvider('microsoft.com')
  provider.setCustomParameters({ prompt: 'select_account' })
  provider.addScope('email')
  provider.addScope('profile')
  return provider
}

export function authErrorMessage(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error && 'code' in error
      ? String((error as { code?: string }).code || '')
      : ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Inicio de sesión cancelado.'
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana de acceso. Reinténtalo; usaremos redirección.'
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase Auth.'
    case 'auth/network-request-failed':
      return 'Sin conexión. Revisa la red e inténtalo de nuevo.'
    case 'auth/account-exists-with-different-credential':
      return 'Ya existe una cuenta con este email usando otro método. Entra con ese método (por ejemplo Google o tu contraseña).'
    case 'auth/operation-not-allowed':
      return 'Este método de acceso aún no está activado.'
    case 'auth/invalid-action-code':
    case 'auth/expired-action-code':
      return 'El enlace ha caducado o ya se usó. Pide uno nuevo.'
    case 'auth/invalid-email':
      return 'Revisa el email: no parece válido.'
    default:
      return fallback
  }
}

function emptyProfile(user: User): UserProfile {
  const now = new Date().toISOString()
  const email = user.email
  return {
    uid: user.uid,
    email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    // Plan starts free; Worker /me/sync-plan upgrades allowlisted emails via Admin.
    plan: 'free',
    bikePreferences: {
      bikeType: 'road',
      preferences: [],
    },
    usage: {
      routesCreatedThisMonth: 0,
      routesSaved: 0,
      monthKey: `${new Date().getUTCFullYear()}-${String(dateMonth()).padStart(2, '0')}`,
    },
    createdAt: now,
    updatedAt: now,
  }
}

function dateMonth(): number {
  return new Date().getUTCMonth() + 1
}

export class AuthService {
  isConfigured(): boolean {
    return isFirebaseConfigured()
  }

  watch(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(getFirebaseAuth(), callback)
  }

  async ensureProfile(user: User): Promise<UserProfile> {
    const ref = doc(getDb(), 'users', user.uid)
    const snap = await getDoc(ref)
    if (snap.exists()) {
      try {
        await communityService.upsertPublicProfile({
          uid: user.uid,
          displayName: user.displayName ?? (snap.data() as UserProfile).displayName,
          photoURL: user.photoURL ?? (snap.data() as UserProfile).photoURL,
          email: user.email ?? (snap.data() as UserProfile).email,
        })
      } catch (error) {
        console.warn('[auth] public profile', error)
      }
      return applyPremiumAllowlist({
        ...(snap.data() as UserProfile),
        email: (snap.data() as UserProfile).email ?? user.email,
      })
    }
    const profile = emptyProfile(user)
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    try {
      await communityService.upsertPublicProfile({
        uid: user.uid,
        displayName: user.displayName,
        photoURL: user.photoURL,
        email: user.email,
      })
    } catch (error) {
      console.warn('[auth] public profile', error)
    }
    return applyPremiumAllowlist(profile)
  }

  watchProfile(uid: string, callback: (profile: UserProfile | null) => void): () => void {
    return onSnapshot(doc(getDb(), 'users', uid), (snap) => {
      if (!snap.exists()) {
        callback(null)
        return
      }
      callback(applyPremiumAllowlist(snap.data() as UserProfile))
    })
  }

  /**
   * Completes Google redirect sign-in after returning from accounts.google.com.
   * Safe to call on every cold start; no-ops when there is no pending redirect.
   * Deduped: React Strict Mode / remounts must not call getRedirectResult twice.
   */
  completeGoogleRedirect(): Promise<User | null> {
    if (!redirectCompletion) {
      redirectCompletion = (async () => {
        const result = await getRedirectResult(getFirebaseAuth())
        if (!result?.user) return null
        await this.ensureProfile(result.user)
        trackSignupCompleted('google')
        return result.user
      })()
    }
    return redirectCompletion
  }

  /** Microsoft (cuentas personales y de trabajo). Web: popup, con redirección de respaldo. */
  async signInMicrosoft(): Promise<User | null> {
    track('signup_started', { method: 'microsoft', ...pendingAuthTrackProps() })
    const auth = getFirebaseAuth()
    const provider = microsoftProvider()
    const current = auth.currentUser
    if (current?.isAnonymous) {
      try {
        const linked = await linkWithPopup(current, provider)
        await this.ensureProfile(linked.user)
        trackSignupCompleted('microsoft_link')
        return linked.user
      } catch (error) {
        const code = errorCode(error)
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') throw error
        if (code === 'auth/operation-not-allowed') throw error
        // Cuenta ya existente u otro fallo de enlace: entrar normalmente.
      }
    }
    try {
      const result = await signInWithPopup(auth, provider)
      await this.ensureProfile(result.user)
      trackSignupCompleted('microsoft')
      return result.user
    } catch (error) {
      if (errorCode(error) === 'auth/popup-blocked') {
        await signInWithRedirect(auth, provider)
        return null
      }
      throw error
    }
  }

  /** Envía un enlace para entrar sin contraseña. `continueUrl` es donde aterriza el enlace. */
  async sendEmailSignInLink(email: string, continueUrl: string): Promise<void> {
    track('signup_started', { method: 'email_link', ...pendingAuthTrackProps() })
    await sendSignInLinkToEmail(getFirebaseAuth(), email.trim(), { url: continueUrl, handleCodeInApp: true })
    try {
      localStorage.setItem(EMAIL_LINK_STORAGE, email.trim())
    } catch {
      /* se pedirá el email al abrir el enlace */
    }
  }

  isEmailSignInLink(link: string): boolean {
    return isSignInWithEmailLink(getFirebaseAuth(), link)
  }

  /** Email guardado al pedir el enlace (mismo dispositivo/navegador). */
  pendingEmailForLink(): string | null {
    try {
      return localStorage.getItem(EMAIL_LINK_STORAGE)
    } catch {
      return null
    }
  }

  async completeEmailSignInLink(email: string, link: string): Promise<User> {
    const auth = getFirebaseAuth()
    const current = auth.currentUser
    let user: User | null = null
    if (current?.isAnonymous) {
      try {
        const linked = await linkWithCredential(current, EmailAuthProvider.credentialWithLink(email.trim(), link))
        user = linked.user
        trackSignupCompleted('email_link_link')
      } catch (error) {
        const code = errorCode(error)
        if (code === 'auth/invalid-action-code' || code === 'auth/expired-action-code') throw error
      }
    }
    if (!user) {
      const result = await signInWithEmailLink(auth, email.trim(), link)
      user = result.user
      trackSignupCompleted('email_link')
    }
    try {
      localStorage.removeItem(EMAIL_LINK_STORAGE)
    } catch {
      /* nada */
    }
    await this.ensureProfile(user)
    return user
  }

  /** Exchange a Worker-minted custom token for a Firebase session (auth bridge return). */
  async completeCustomToken(customToken: string, method = 'google'): Promise<User> {
    const result = await signInWithCustomToken(getFirebaseAuth(), customToken)
    await this.ensureProfile(result.user)
    trackSignupCompleted(method)
    return result.user
  }

  /** GIS access token → Firebase session (no /__/auth redirect). */
  async signInGoogleWithAccessToken(accessToken: string): Promise<User> {
    const auth = getFirebaseAuth()
    const credential = GoogleAuthProvider.credential(null, accessToken)
    const current = auth.currentUser
    // Guest → Google: link so the anon UID (and Free usage) is preserved.
    if (current?.isAnonymous) {
      try {
        const linked = await linkWithCredential(current, credential)
        await this.ensureProfile(linked.user)
        trackSignupCompleted('google_link')
        return linked.user
      } catch (error) {
        const code =
          typeof error === 'object' && error && 'code' in error
            ? String((error as { code?: string }).code || '')
            : ''
        if (
          code !== 'auth/credential-already-in-use' &&
          code !== 'auth/email-already-in-use' &&
          code !== 'auth/provider-already-linked'
        ) {
          throw error
        }
        // Google account already exists — continue with a normal sign-in (new UID).
      }
    }
    const result = await signInWithCredential(auth, credential)
    await this.ensureProfile(result.user)
    trackSignupCompleted('google')
    return result.user
  }

  /**
   * Google sign-in via Firebase popup/redirect helpers on the current host.
   * Prefer signInGoogle() which tries GIS first.
   */
  async signInGoogleDirect(): Promise<User | null> {
    const auth = getFirebaseAuth()
    const current = auth.currentUser

    if (current?.isAnonymous) {
      try {
        const linked = await linkWithPopup(current, googleProvider)
        await this.ensureProfile(linked.user)
        trackSignupCompleted('google_link')
        return linked.user
      } catch (error) {
        const code =
          typeof error === 'object' && error && 'code' in error
            ? String((error as { code?: string }).code || '')
            : ''
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          throw error
        }
        if (
          code !== 'auth/credential-already-in-use' &&
          code !== 'auth/email-already-in-use' &&
          code !== 'auth/provider-already-linked' &&
          code !== 'auth/popup-blocked'
        ) {
          // Unexpected link failure — fall through to normal Google sign-in.
          console.warn('[auth] linkWithPopup failed, falling back', error)
        }
      }
    }

    // Prefer popup even on mobile when authDomain is first-party — redirect + SW
    // historically left users on /login with no session.
    try {
      const result = await signInWithPopup(auth, googleProvider)
      await this.ensureProfile(result.user)
      trackSignupCompleted('google')
      return result.user
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code?: string }).code || '')
          : ''
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw error
      }
      if (code === 'auth/popup-blocked' || prefersGoogleRedirect()) {
        await signInWithRedirect(auth, googleProvider)
        return null
      }
      throw error
    }
  }

  async signInGoogle(): Promise<User | null> {
    track('signup_started', { method: 'google', ...pendingAuthTrackProps() })
    if (typeof window !== 'undefined' && needsGoogleAuthBridge()) {
      startGoogleAuthBridge(googleBridgeReturnUrl(window.location.origin))
      return null
    }

    return withAuthLock(async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          const clientId = googleOAuthClientId()
          const clientSource = import.meta.env.VITE_GOOGLE_CLIENT_ID ? 'VITE_GOOGLE_CLIENT_ID' : 'default-web-client-id'
          console.log('[auth] native Google sign-in start clientId=' + clientId + ' source=' + clientSource)
          const native = await nativeGoogleSignIn(clientId)
          console.log('[auth] native Google sign-in result uid=' + native.uid + ' email=' + native.email + ' idTokenPresent=' + (native.idToken != null))
          const auth = getFirebaseAuth()
          const current = auth.currentUser
          const idToken = native.idToken || ''

          // The native plugin already signs in to Firebase via signInWithCredential.
          // If Firebase already has a non-anonymous user matching the native uid,
          // the session is complete — just ensure the profile.
          console.log('[auth] native flow checking firebase session: currentUid=' + (current?.uid ?? 'null') + ' isAnonymous=' + (current?.isAnonymous ?? 'null') + ' nativeUid=' + (native.uid ?? 'null'))
          if (current && !current.isAnonymous && current.uid === native.uid) {
            console.log('[auth] native Firebase session already active uid=' + current.uid)
            await this.ensureProfile(current)
            trackSignupCompleted('google')
            return current
          }

          // Link anonymous -> Google account (preserves free usage).
          if (current?.isAnonymous && native.uid && idToken) {
            try {
              const credential = GoogleAuthProvider.credential(idToken)
              const linked = await linkWithCredential(current, credential)
              console.log('[auth] native Google link uid=' + linked.user.uid)
              await this.ensureProfile(linked.user)
              trackSignupCompleted('google_link')
              return linked.user
            } catch (error) {
              const code =
                typeof error === 'object' && error && 'code' in error
                  ? String((error as { code?: string }).code || '')
                  : ''
              if (
                code !== 'auth/credential-already-in-use' &&
                code !== 'auth/email-already-in-use' &&
                code !== 'auth/provider-already-linked'
              ) {
                throw error
              }
            }
          }

          // Fall back: try linking/signing-in with the returned idToken.
          // If the plugin already authenticated (current.uid === native.uid),
          // we would have returned above; this is the case where uid mismatch or
          // the native plugin did NOT complete Firebase sign-in.
          if (native.uid && native.email && idToken) {
            const credential = GoogleAuthProvider.credential(idToken)
            const result = await signInWithCredential(auth, credential)
            console.log('[auth] native Google sign-inWithCredential uid=' + result.user.uid)
            await this.ensureProfile(result.user)
            trackSignupCompleted('google')
            return result.user
          }

          // Plugin resolved but no usable idToken: still try to grab the current
          // Firebase user so GIS/redirect fallback doesn't trigger and cause
          // origin_mismatch in the native context where web OAuth is unavailable.
          if (current && !current.isAnonymous && current.uid === native.uid) {
            console.log('[auth] native Google completed via plugin auth uid=' + current.uid)
            await this.ensureProfile(current)
            trackSignupCompleted('google')
            return current
          }

          console.warn('[auth] native Google sign-in resolved but no session; cannot complete')
          throw new Error('Firebase no recibió la sesión de Google.')
        } catch (error) {
          console.warn('[auth] native Google sign-in failed', error)
          const message =
            typeof error === 'object' && error && 'message' in error
              ? String((error as { message?: string }).message || '')
              : 'Inicio con Google no disponible en Android todavía.'
          throw new Error(message)
        }
      }  // <-- cierra el catch native

      // Only reach here on web platform. On native, native sign-in is the
      // authoritative path — never fall back to browser-based GIS/redirect
      // (which causes origin_mismatch/400 on Android WebView).
      if (Capacitor.isNativePlatform()) {
        throw new Error('Native Google sign-in failed. No web fallback on Android.')
      }

      try {
        console.log('[auth] web OAuth fallback: requestGoogleAccessToken (GIS) invoked=true')
        const accessToken = await requestGoogleAccessToken()
        console.log('[auth] GIS accessToken present=' + (accessToken != null && accessToken.length > 0))
        return await this.signInGoogleWithAccessToken(accessToken)
      } catch (error) {
        const code =
          typeof error === 'object' && error && 'code' in error
            ? String((error as { code?: string }).code || '')
            : ''
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          throw error
        }
        console.warn('[auth] GIS Google sign-in failed, falling back to Firebase helper', error)
      }

      console.log('[auth] web OAuth fallback: signInWithPopup/Redirect invoked=true')
      return this.signInGoogleDirect()
    })
  }

  async signInEmail(email: string, password: string): Promise<User> {
    return withAuthLock(async () => {
      const result = await signInWithEmailAndPassword(getFirebaseAuth(), email, password)
      await this.ensureProfile(result.user)
      return result.user
    })
  }

  async registerEmail(email: string, password: string, displayName?: string): Promise<User> {
    return withAuthLock(async () => {
      const auth = getFirebaseAuth()
      const current = auth.currentUser

      // If currently anonymous, link the email credential to preserve UID and usage
      if (current?.isAnonymous) {
        track('signup_started', { method: 'email_link' })
        const credential = EmailAuthProvider.credential(email, password)
        const linked = await linkWithCredential(current, credential)
        if (displayName) {
          await updateProfile(linked.user, { displayName })
        }
        await this.ensureProfile(linked.user)
        trackSignupCompleted('email_link')
        return linked.user
      }

      // Normal signup for non-anonymous users
      track('signup_started', { method: 'email' })
      const result = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password)
      if (displayName) {
        await updateProfile(result.user, { displayName })
      }
      await this.ensureProfile(result.user)
      trackSignupCompleted('email')
      return result.user
    })
  }

  async resetPassword(email: string): Promise<void> {
    await sendPasswordResetEmail(getFirebaseAuth(), email)
  }

  async logout(): Promise<void> {
    await signOut(getFirebaseAuth())
  }

  async updateBikePreferences(uid: string, bikePreferences: UserProfile['bikePreferences']): Promise<void> {
    const ref = doc(getDb(), 'users', uid)
    await setDoc(
      ref,
      {
        bikePreferences,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
  }

  async updateNotifications(
    uid: string,
    notifications: NonNullable<UserProfile['notifications']>,
  ): Promise<void> {
    const ref = doc(getDb(), 'users', uid)
    await setDoc(
      ref,
      {
        notifications,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
  }

  /** Client-side usage counters (Spark — no Cloud Functions required). */
  async recordRouteCreated(uid: string): Promise<void> {
    const ref = doc(getDb(), 'users', uid)
    const snap = await getDoc(ref)
    const key = utcMonthKey()
    const usage = (snap.data()?.usage as UserProfile['usage'] | undefined) ?? {
      routesCreatedThisMonth: 0,
      routesSaved: 0,
      monthKey: key,
    }
    const created =
      usage.monthKey === key ? (usage.routesCreatedThisMonth ?? 0) + 1 : 1
    await setDoc(
      ref,
      {
        usage: {
          ...usage,
          routesCreatedThisMonth: created,
          routesSaved: usage.routesSaved ?? 0,
          monthKey: key,
          // Month rollover resets soft Objetivo trial.
          freeCircularUsedThisMonth: usage.monthKey === key ? (usage.freeCircularUsedThisMonth ?? 0) : 0,
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
  }

  async recordRouteSaved(uid: string): Promise<void> {
    const ref = doc(getDb(), 'users', uid)
    const snap = await getDoc(ref)
    const usage = (snap.data()?.usage as UserProfile['usage'] | undefined) ?? {
      routesCreatedThisMonth: 0,
      routesSaved: 0,
      monthKey: utcMonthKey(),
    }
    await setDoc(
      ref,
      {
        usage: {
          ...usage,
          routesSaved: (usage.routesSaved ?? 0) + 1,
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
  }

  async recordRouteDeleted(uid: string): Promise<void> {
    const ref = doc(getDb(), 'users', uid)
    const snap = await getDoc(ref)
    const usage = (snap.data()?.usage as UserProfile['usage'] | undefined) ?? {
      routesCreatedThisMonth: 0,
      routesSaved: 0,
      monthKey: utcMonthKey(),
    }
    await setDoc(
      ref,
      {
        usage: {
          ...usage,
          routesSaved: Math.max(0, (usage.routesSaved ?? 0) - 1),
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
  }

  // GPX and Objetivo quota counters are mutated exclusively by the routing Worker.
  // Firestore rules intentionally make these usage fields server-owned.
}

export const authService = new AuthService()
