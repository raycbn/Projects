/**
 * S15 · Precalcula el perfil de los 30 puertos del catálogo al compilar.
 *
 * Pide cada subida (salida → cima) UNA vez al servidor público y gratuito de BRouter
 * (datos © OpenStreetMap, ODbL) y guarda `public/data/puertos/<slug>.json`. Solo se publica
 * el perfil de un puerto si cuadra con las cifras de referencia del catálogo (longitud,
 * desnivel, cota y final junto a la cima); si no, la página sale con los datos de referencia.
 * Con la misma huella de catálogo (`index.json`) reutiliza lo ya generado (caché del CI).
 *
 * Uso: vite-node scripts/build-climb-profiles.ts [--force]
 * Sale con 1 si ningún perfil es válido; build-production.sh lo trata como aviso.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLIMBS } from '../src/content/climbs'
import { brouterUrl, buildClimbProfile, catalogHash, verifyClimbProfile } from './climb-profiles-lib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'data', 'puertos')
const indexPath = join(outDir, 'index.json')
const PROFILE = 'fastbike'
const hash = catalogHash(CLIMBS)
const gha = Boolean(process.env.GITHUB_ACTIONS)

type Index = { catalogHash: string; generatedAt: string; verified: string[]; failed: Array<{ slug: string; reason: string }> }

function readIndex(): Index | null {
  try {
    return JSON.parse(readFileSync(indexPath, 'utf8')) as Index
  } catch {
    return null
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  mkdirSync(outDir, { recursive: true })
  const previous = readIndex()
  if (!process.argv.includes('--force') && previous?.catalogHash === hash && previous.verified.length > 0) {
    const allThere = previous.verified.every((s) => existsSync(join(outDir, `${s}.json`)))
    if (allThere) {
      console.log(`OK perfiles de puertos en caché (${previous.verified.length}/${CLIMBS.length})`)
      return
    }
  }

  const generatedAt = new Date().toISOString().slice(0, 10)
  const index: Index = { catalogHash: hash, generatedAt, verified: [], failed: [] }
  for (const climb of CLIMBS) {
    const file = join(outDir, `${climb.slug}.json`)
    try {
      // El servidor público responde a veces 400/429 por carga: hasta 3 intentos espaciados.
      let res: Response | null = null
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (attempt > 0) await sleep(5000 * attempt)
        res = await fetch(brouterUrl(climb, PROFILE), { signal: AbortSignal.timeout(45_000) }).catch(() => null)
        if (res?.ok) break
      }
      if (!res?.ok) throw new Error(`BRouter respondió ${res?.status ?? 'sin respuesta'}`)
      const fc = (await res.json()) as { features?: Array<{ geometry?: { coordinates?: number[][] } }> }
      const built = buildClimbProfile(fc.features?.[0]?.geometry?.coordinates ?? [], climb, {
        source: `BRouter (${PROFILE}) · datos © OpenStreetMap contributors (ODbL)`,
        generatedAt,
      })
      const errors = verifyClimbProfile(built, climb)
      const line = `${climb.slug}: ${(built.distanceMeters / 1000).toFixed(1)} km, +${built.gainMeters} m, cota ${built.topElevationMeters} m`
      if (errors.length) throw new Error(`${line} → ${errors.join('; ')}`)
      const { end: _end, ...out } = built
      writeFileSync(file, `${JSON.stringify(out)}\n`)
      index.verified.push(climb.slug)
      console.log(`OK ${line}`)
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err)
      rmSync(file, { force: true })
      index.failed.push({ slug: climb.slug, reason })
      console.log(`${gha ? '::warning title=S15 puerto::' : 'AVISO '}${climb.slug}: ${reason}`)
    }
    await sleep(1000)
  }
  writeFileSync(indexPath, `${JSON.stringify(index, null, 1)}\n`)
  const summary = `Perfiles de puertos: ${index.verified.length}/${CLIMBS.length} válidos`
  console.log(summary)
  if (gha) console.log(`::notice title=S15 puertos::${summary}`)
  if (index.verified.length === 0) process.exit(1)
}

main().catch((err) => {
  console.error(`ERROR perfiles de puertos: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
})
