import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { getDb, isFirebaseConfigured } from '@/lib/firebase'

/**
 * Denuncias y bloqueos (política de contenido generado por usuarios de Google Play).
 * - Denuncias: `contentReports/{id}`; solo se crean, nadie las lee desde el cliente.
 * - Bloqueos: `blocks/{uid}/users/{bloqueado}`; el contenido de un bloqueado se oculta.
 */
export type ReportTargetType = 'user' | 'route' | 'activity'

export const REPORT_REASONS = [
  { id: 'spam', label: 'Spam o publicidad' },
  { id: 'offensive', label: 'Contenido ofensivo o de odio' },
  { id: 'harassment', label: 'Acoso o intimidación' },
  { id: 'sexual', label: 'Contenido sexual o inapropiado' },
  { id: 'dangerous', label: 'Ruta peligrosa o ilegal' },
  { id: 'impersonation', label: 'Suplantación de identidad' },
  { id: 'other', label: 'Otro motivo' },
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]['id']

export type ReportInput = {
  reporterId: string
  targetType: ReportTargetType
  targetId: string
  targetOwnerId: string
  reason: ReportReason
  details?: string
}

const listeners = new Set<() => void>()
let cache: { uid: string; ids: Set<string> } | null = null

export class ModerationService {
  isConfigured(): boolean {
    return isFirebaseConfigured()
  }

  async report(input: ReportInput): Promise<void> {
    const ref = doc(collection(getDb(), 'contentReports'))
    await setDoc(ref, {
      reporterId: input.reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
      targetOwnerId: input.targetOwnerId,
      reason: input.reason,
      details: (input.details ?? '').trim().slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
    })
  }

  async listBlockedIds(uid: string): Promise<Set<string>> {
    if (cache?.uid === uid) return new Set(cache.ids)
    const snap = await getDocs(collection(getDb(), 'blocks', uid, 'users'))
    const ids = new Set(snap.docs.map((d) => d.id))
    cache = { uid, ids }
    return new Set(ids)
  }

  async block(uid: string, blockedUid: string): Promise<void> {
    if (!uid || !blockedUid || uid === blockedUid) return
    await setDoc(doc(getDb(), 'blocks', uid, 'users', blockedUid), {
      blockedUid,
      createdAt: serverTimestamp(),
    })
    if (cache?.uid === uid) cache.ids.add(blockedUid)
    else cache = null
    notify()
  }

  async unblock(uid: string, blockedUid: string): Promise<void> {
    await deleteDoc(doc(getDb(), 'blocks', uid, 'users', blockedUid))
    if (cache?.uid === uid) cache.ids.delete(blockedUid)
    notify()
  }

  /** Se avisa cuando cambia la lista de bloqueados, para refrescar listados. */
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  /** Solo para tests. */
  resetCache(): void {
    cache = null
  }
}

function notify() {
  for (const l of listeners) l()
}

export const moderationService = new ModerationService()

/** Quita de una lista los elementos cuyo autor está bloqueado. */
export function withoutBlocked<T>(rows: T[], blocked: Set<string>, ownerOf: (row: T) => string | undefined | null): T[] {
  if (!blocked.size) return rows
  return rows.filter((row) => {
    const owner = ownerOf(row)
    return !owner || !blocked.has(owner)
  })
}
