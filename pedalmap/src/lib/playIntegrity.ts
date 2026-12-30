/**
 * A06 · Play Integrity desde la app Android.
 *
 * Antes de `/beta/claim`, `/play/verify` y `/play/gift`, la app pide un token de
 * integridad ligado a la acción y a la cuenta, y lo manda en `X-Play-Integrity`.
 * El Worker decide qué hacer según `PLAY_INTEGRITY_MODE` (apagado por defecto).
 *
 * Solo con `VITE_PLAY_INTEGRITY=true` (variable del repositorio PEDALMAP_PLAY_INTEGRITY
 * en el workflow de Android). Si el token no llega a tiempo, la petición sale sin él.
 */
import { Capacitor, registerPlugin } from '@capacitor/core'

export type IntegrityAction = 'beta_claim' | 'play_verify' | 'play_gift'

interface PlayIntegrityPlugin {
  requestToken(options: { requestHash: string }): Promise<{ token: string }>
}

const PlayIntegrity = registerPlugin<PlayIntegrityPlugin>('PlayIntegrity')

export const PLAY_INTEGRITY_HEADER = 'X-Play-Integrity'

export function playIntegrityFlagOn(env: Record<string, unknown> = import.meta.env): boolean {
  return String(env.VITE_PLAY_INTEGRITY ?? '').trim().toLowerCase() === 'true'
}

/** Igual que el Worker: sha256(`pedalmap-integrity:<acción>:<uid>`) en hex. */
export async function integrityRequestHash(action: IntegrityAction, uid: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`pedalmap-integrity:${action}:${uid}`))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function playIntegrityHeaders(
  action: IntegrityAction,
  uid: string,
  deps: {
    enabled?: boolean
    requestToken?: (options: { requestHash: string }) => Promise<{ token: string }>
    timeoutMs?: number
  } = {},
): Promise<Record<string, string>> {
  const enabled =
    deps.enabled ??
    (playIntegrityFlagOn() && Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('PlayIntegrity'))
  if (!enabled || !uid) return {}
  const requestToken = deps.requestToken ?? ((o) => PlayIntegrity.requestToken(o))
  try {
    const requestHash = await integrityRequestHash(action, uid)
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), deps.timeoutMs ?? 5000))
    const result = await Promise.race([requestToken({ requestHash }), timeout])
    return result?.token ? { [PLAY_INTEGRITY_HEADER]: result.token } : {}
  } catch {
    return {}
  }
}
