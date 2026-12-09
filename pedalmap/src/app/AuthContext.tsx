import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { User } from 'firebase/auth'
import type { UserProfile } from '@/domain/types'
import { authErrorMessage, authService } from '@/services/AuthService'
import { consumeCustomTokenFromUrl } from '@/lib/authBridge'
import { isFirebaseConfigured } from '@/lib/firebase'
import { syncServerPlan } from '@/lib/planSync'
import { Capacitor } from '@capacitor/core'
import { getLocale, onLocaleChange, t as tNow } from '@/i18n/i18n'

/** DEV-ONLY: fake host user so the embedded Fuel flow can be tested without
 *  touching production Firebase. Stripped by the runtime guard below and never
 *  imported by production bundles (DevPresetPage is DEV-lazy). */
const IS_DEV = import.meta.env.DEV
const DEV_USER = {
  uid: 'dev-001',
  email: 'dev@pedalmap.es',
  isAnonymous: false,
  displayName: 'DEV PedalMap',
  getIdToken: async () => 'dev-token',
  providerId: 'password',
  providerData: [],
} as unknown as User

interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  firebaseReady: boolean
  authError: string | null
  clearAuthError: () => void
  signInGoogle: () => Promise<void>
  signInEmail: (email: string, password: string) => Promise<void>
  registerEmail: (email: string, password: string, name?: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  logout: () => Promise<void>
  updateBikePreferences: (bikePreferences: UserProfile['bikePreferences']) => Promise<void>
  updateNotifications: (
    notifications: NonNullable<UserProfile['notifications']>,
  ) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

// Avoid starting the Google redirect flow while a URL-delivered custom-token
// handoff is still completing across StrictMode effect re-mounts.
let customTokenCompletion: Promise<unknown> | null = null

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const firebaseReady = isFirebaseConfigured()

  // Guarda el idioma de la app en el perfil para que los correos lleguen en ese idioma.
  const profileLocale = profile?.locale
  const profileUid = user && !user.isAnonymous && profile ? user.uid : null
  useEffect(() => {
    if (!profileUid) return
    const sync = () => {
      const current = getLocale()
      if (current !== profileLocale) {
        void authService.updateLocale(profileUid, current).catch((error) => console.warn('[auth] locale', error))
      }
    }
    sync()
    return onLocaleChange(sync)
  }, [profileUid, profileLocale])

  useEffect(() => {
    // DEV-ONLY override: fake host auth (Free/Premium) so the PedalMap -> Fuel
    // flow can be validated on the dev server/emulator WITHOUT contacting
    // production Firebase. No-op in production builds.
    if (IS_DEV && typeof window !== 'undefined') {
      const devPlan = sessionStorage.getItem('pm_dev_auth')
      if (devPlan === 'free' || devPlan === 'premium') {
        setUser(DEV_USER)
        setProfile({
          uid: DEV_USER.uid,
          email: DEV_USER.email,
          displayName: DEV_USER.displayName,
          photoURL: null,
          plan: devPlan,
          bikePreferences: { bikeType: 'road', preferences: [] },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          usage: {
            routesCreatedThisMonth: 0,
            routesSaved: 0,
            monthKey: `${new Date().getUTCFullYear()}-${String(
              new Date().getUTCMonth() + 1,
            ).padStart(2, '0')}`,
          },
        } as unknown as UserProfile)
        setLoading(false)
        return
      }
    }

    if (!firebaseReady) {
      setLoading(false)
      return
    }
    let cancelled = false
    let authRevision = 0
    let unsubProfile: (() => void) | undefined

    // Listen first so persistence / GIS / redirect all update UI the same way.
    const unsubAuth = authService.watch(async (next) => {
      if (cancelled) return
      const revision = ++authRevision
      unsubProfile?.()
      unsubProfile = undefined
      setUser(next)
      setProfile(null)
      if (next?.isAnonymous) {
        // Preserve legacy guest sessions for explicit account linking, but do not create a profile or grant route access.
        setLoading(false)
        return
      }
      if (next) {
        try {
          await authService.ensureProfile(next)
          if (cancelled || revision !== authRevision) return
          if (!next.isAnonymous) {
            await syncServerPlan()
            if (cancelled || revision !== authRevision) return
          }
          const p = await authService.ensureProfile(next)
          if (cancelled || revision !== authRevision) return
          setProfile({
            ...p,
            email: p.email ?? next.email,
          })
          unsubProfile = authService.watchProfile(next.uid, (live) => {
            if (live && !cancelled && revision === authRevision) {
              setProfile({
                ...live,
                email: live.email ?? next.email,
              })
            }
          })
        } catch (error) {
          console.error('[auth] profile', error)
          if (!cancelled && revision === authRevision) setProfile(null)
        }
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    void (async () => {
      try {
        const customToken = consumeCustomTokenFromUrl()
        if (customToken) {
          const completion = authService.completeCustomToken(customToken)
          customTokenCompletion = completion
          try {
            await completion
          } finally {
            if (customTokenCompletion === completion) customTokenCompletion = null
          }
          return
        }
        // A StrictMode re-mount may see the URL after the token fragment has
        // already been removed. Wait for the existing custom-token session
        // instead of starting a competing Google redirect completion.
        if (customTokenCompletion) {
          await customTokenCompletion
          return
        }
        // On native Android/iOS, avoid calling getRedirectResult() which can
        // trigger signInWithRedirect from the WebView (accounts.google.com),
        // resulting in origin_mismatch / 400 errors. Native apps use the
        // GoogleSignIn plugin (startActivityForResult) for sign-in.
        if (!Capacitor.isNativePlatform()) {
          await authService.completeGoogleRedirect()
        }
      } catch (error) {
        console.error('[auth] Google session completion failed')
        if (!cancelled) {
          setAuthError(authErrorMessage(error, 'No se pudo iniciar sesión con Google.'))
        }
      }
    })()

    return () => {
      cancelled = true
      unsubProfile?.()
      unsubAuth()
    }
  }, [firebaseReady])

  const value: AuthContextValue = {
    user,
    profile,
    loading,
    firebaseReady,
    authError,
    clearAuthError() {
      setAuthError(null)
    },
    async signInGoogle() {
      setAuthError(null)
      await authService.signInGoogle()
    },
    async signInEmail(email, password) {
      setAuthError(null)
      await authService.signInEmail(email, password)
    },
    async registerEmail(email, password, name) {
      setAuthError(null)
      await authService.registerEmail(email, password, name)
    },
    async resetPassword(email) {
      setAuthError(null)
      await authService.resetPassword(email)
    },
    async logout() {
      await authService.logout()
    },
    async updateBikePreferences(bikePreferences) {
      if (!user) throw new Error(tNow('err.signInRequired'))
      await authService.updateBikePreferences(user.uid, bikePreferences)
      setProfile((prev) => (prev ? { ...prev, bikePreferences } : prev))
    },
    async updateNotifications(notifications) {
      if (!user) throw new Error(tNow('err.signInRequired'))
      await authService.updateNotifications(user.uid, notifications)
      setProfile((prev) => (prev ? { ...prev, notifications } : prev))
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
