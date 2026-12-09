import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getDb, isFirebaseConfigured } from '@/lib/firebase'

/**
 * Foto de perfil y portada sin Firebase Storage: la imagen se recorta y comprime
 * en el dispositivo y se guarda como data URL en Firestore.
 * - Avatar: cuadrado 160 px (~10–20 KB) en publicProfiles/{uid}.avatar (sale en listas).
 * - Portada: 1200×400 (~60–150 KB) en profileMedia/{uid}.banner (solo en la ficha).
 */

export const AVATAR_SIZE = 160
export const BANNER_WIDTH = 1200
export const BANNER_HEIGHT = 400
/** Límites que también comprueban las reglas de Firestore. */
export const AVATAR_MAX_CHARS = 40_000
export const BANNER_MAX_CHARS = 400_000

export class ImageTooLargeError extends Error {}

type Crop = { sx: number; sy: number; sw: number; sh: number }

/** Recorte centrado que cubre el destino (como object-fit: cover). */
export function coverCrop(srcW: number, srcH: number, dstW: number, dstH: number): Crop {
  const srcRatio = srcW / srcH
  const dstRatio = dstW / dstH
  if (srcRatio > dstRatio) {
    const sw = Math.round(srcH * dstRatio)
    return { sx: Math.round((srcW - sw) / 2), sy: 0, sw, sh: srcH }
  }
  const sh = Math.round(srcW / dstRatio)
  return { sx: 0, sy: Math.round((srcH - sh) / 2), sw: srcW, sh }
}

async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('No se pudo leer la imagen'))
      img.src = url
    })
    return img
  } finally {
    // Se revoca tras decodificar: el canvas ya no necesita la URL.
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}

/** Recorta y comprime a data URL (WebP si el navegador lo soporta, si no JPEG) bajo maxChars. */
export async function compressImage(
  file: Blob,
  width: number,
  height: number,
  maxChars: number,
): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen')
  const img = await loadImage(file)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo procesar la imagen')
  const { sx, sy, sw, sh } = coverCrop(img.naturalWidth, img.naturalHeight, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height)

  const webp = canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp')
  const type = webp ? 'image/webp' : 'image/jpeg'
  for (const quality of [0.82, 0.72, 0.6, 0.5, 0.4]) {
    const url = canvas.toDataURL(type, quality)
    if (url.length <= maxChars) return url
  }
  throw new ImageTooLargeError('La imagen es demasiado pesada incluso comprimida')
}

export class ProfileMediaService {
  isConfigured(): boolean {
    return isFirebaseConfigured()
  }

  async getBanner(uid: string): Promise<string | null> {
    try {
      const snap = await getDoc(doc(getDb(), 'profileMedia', uid))
      const banner = snap.data()?.banner
      return typeof banner === 'string' ? banner : null
    } catch {
      return null
    }
  }

  async setBanner(uid: string, banner: string | null): Promise<void> {
    await setDoc(doc(getDb(), 'profileMedia', uid), { banner, updatedAt: serverTimestamp() }, { merge: true })
  }
}

export const profileMediaService = new ProfileMediaService()

/** Foto a mostrar: la subida por el ciclista, si no la de su cuenta (Google). */
export function profilePhoto(p: { avatar?: string | null; photoURL?: string | null } | null | undefined): string | null {
  return p?.avatar || p?.photoURL || null
}
