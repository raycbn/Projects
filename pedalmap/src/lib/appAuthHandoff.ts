/**
 * Login de la app Android con métodos que no tienen SDK nativo (Microsoft, enlace por email):
 * el inicio de sesión se hace en el navegador del móvil y la sesión vuelve a la app por
 * `pedalmap://auth?ct=…`.
 *
 * Cualquier app podría registrar el esquema `pedalmap://`, así que lo que viaja por ahí va
 * cifrado (AES-GCM) con una clave de un solo uso que la app genera y guarda; la clave llega
 * al navegador en el fragmento (#k=…) de la URL que abre la propia app. Quien intercepte el
 * retorno solo ve texto cifrado.
 */

export const APP_AUTH_ORIGIN = 'https://pedalmap.es'
export const APP_AUTH_SCHEME_URL = 'pedalmap://auth'
const KEY_STORAGE = 'pm_app_auth_key'
const KEY_TTL_MS = 30 * 60 * 1000

export type BrowserLoginProvider = 'microsoft'

function b64urlEncode(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(text: string): Uint8Array<ArrayBuffer> {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Clave válida: 32 bytes en base64url. */
export function isHandoffKey(value: string | null | undefined): value is string {
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) return false
  try {
    return b64urlDecode(value).length === 32
  } catch {
    return false
  }
}

async function importKey(keyB64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', b64urlDecode(keyB64), 'AES-GCM', false, ['encrypt', 'decrypt'])
}

export function newHandoffKey(): string {
  return b64urlEncode(crypto.getRandomValues(new Uint8Array(32)))
}

export async function encryptHandoff(keyB64: string, plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importKey(keyB64), new TextEncoder().encode(plaintext)),
  )
  const out = new Uint8Array(iv.length + ct.length)
  out.set(iv)
  out.set(ct, iv.length)
  return b64urlEncode(out)
}

export async function decryptHandoff(keyB64: string, payload: string): Promise<string> {
  const data = b64urlDecode(payload)
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: data.slice(0, 12) },
    await importKey(keyB64),
    data.slice(12),
  )
  return new TextDecoder().decode(plain)
}

/** App: genera y guarda la clave de este intento de login. */
export function rememberHandoffKey(): string {
  const key = newHandoffKey()
  try {
    localStorage.setItem(KEY_STORAGE, JSON.stringify({ key, at: Date.now() }))
  } catch {
    /* almacenamiento no disponible: el retorno fallará con un mensaje claro */
  }
  return key
}

/** App: recupera (y borra) la clave pendiente; null si no hay o ha caducado. */
export function takeHandoffKey(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(KEY_STORAGE)
    localStorage.removeItem(KEY_STORAGE)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { key?: string; at?: number }
    if (!isHandoffKey(parsed.key) || !parsed.at || now - parsed.at > KEY_TTL_MS) return null
    return parsed.key
  } catch {
    return null
  }
}

/** URL que la app abre en el navegador para entrar con un proveedor. */
export function browserLoginUrl(provider: BrowserLoginProvider, key: string): string {
  const url = new URL('/auth/app', APP_AUTH_ORIGIN)
  url.searchParams.set('provider', provider)
  url.hash = `k=${key}`
  return url.toString()
}

/** URL de vuelta a la app con la sesión cifrada. */
export function appReturnUrl(cipher: string): string {
  return `${APP_AUTH_SCHEME_URL}?ct=${encodeURIComponent(cipher)}`
}

/** Lee `ct` de un `pedalmap://auth?ct=…`; null si la URL no es un retorno de login. */
export function parseAppReturn(raw: string): string | null {
  try {
    const url = new URL(raw)
    if (url.protocol !== 'pedalmap:' || url.hostname !== 'auth') return null
    return url.searchParams.get('ct')
  } catch {
    return null
  }
}
