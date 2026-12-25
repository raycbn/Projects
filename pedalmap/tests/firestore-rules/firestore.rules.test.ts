import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const projectId = 'demo-pedalmap-rules'
const firestoreHost = '127.0.0.1'
const firestorePort = 8180
const privateStub = () => ({
  followersCount: 0,
  followingCount: 0,
  routesPublicCount: 0,
  isPublic: false,
  displayName: null,
  photoURL: null,
  bio: '',
  updatedAt: serverTimestamp(),
})

let testEnv: RulesTestEnvironment

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: firestoreHost,
      port: firestorePort,
      rules: readFileSync(resolve(process.cwd(), 'firebase/firestore.rules'), 'utf8'),
    },
  })
})

beforeEach(async () => {
  await testEnv.clearFirestore()
})

afterAll(async () => {
  await testEnv.cleanup()
})

async function seed(path: string, data: Record<string, unknown>) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), data)
  })
}

function registeredContext(uid: string) {
  return testEnv.authenticatedContext(uid, {
    email: `${uid}@example.invalid`,
    firebase: { sign_in_provider: 'password' },
  })
}

function anonymousContext(uid: string) {
  return testEnv.authenticatedContext(uid, {
    firebase: { sign_in_provider: 'anonymous', identities: {} },
  })
}

describe('Firestore Rules — identidad y comunidad', () => {
  it('bloquea todas las lecturas de producto de sesiones anónimas y no autenticadas', async () => {
    await seed('users/anon-user', {
      uid: 'anon-user',
      email: null,
      displayName: null,
      plan: 'free',
      usage: { routesCreatedThisMonth: 0, routesSaved: 0, monthKey: '2026-11' },
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await seed('routes/public-route', { userId: 'cyclist-a', isPublic: true, title: 'Public route' })
    await seed('routeShares/public-route', { userId: 'cyclist-a', title: 'Public route' })
    await seed('publicProfiles/public-cyclist', { userId: 'cyclist-a', isPublic: true, displayName: 'Cyclist' })
    await seed('activities/public-activity', { userId: 'cyclist-a', isPublic: true, title: 'Activity' })
    await seed('routeCheers/public-route', { count: 1, updatedAt: new Date() })
    await seed('segments/public-segment', { createdBy: 'cyclist-a', isPublic: true, title: 'Segment' })
    await seed('segmentEfforts/public-effort', { userId: 'cyclist-a', segmentId: 'public-segment' })
    await seed('challenges/public-challenge', { createdBy: 'cyclist-a', isPublic: true, title: 'Challenge' })
    await seed('challengeEntries/public-entry', { challengeId: 'public-challenge', score: 10 })
    await seed('rankings/global/entries/cyclist-a', { userId: 'cyclist-a', score: 10 })

    const anonymousDb = anonymousContext('anon-user').firestore()
    const unauthenticatedDb = testEnv.unauthenticatedContext().firestore()

    await assertFails(getDocFromServer(doc(anonymousDb, 'users/anon-user')))
    await assertFails(updateDoc(doc(anonymousDb, 'users/anon-user'), { updatedAt: new Date() }))
    await assertFails(setDoc(doc(anonymousDb, 'activities/anon-activity'), {
      userId: 'anon-user', title: 'Anonymous activity', isPublic: false,
    }))

    // S04: rutas, perfiles y actividades marcados públicos se leen sin cuenta
    // (cubierto en «puertas abiertas en lectura»). Un enlace sin routeId sigue cerrado.
    for (const path of [
      'routeShares/public-route',
      'routeCheers/public-route',
      'segments/public-segment',
      'segmentEfforts/public-effort',
      'challenges/public-challenge',
      'challengeEntries/public-entry',
      'rankings/global/entries/cyclist-a',
    ]) {
      await assertFails(getDocFromServer(doc(anonymousDb, path)))
      await assertFails(getDocFromServer(doc(unauthenticatedDb, path)))
    }
  })

  it('permite al titular crear un perfil público mínimo válido', async () => {
    const db = registeredContext('cyclist-a').firestore()
    await assertSucceeds(
      setDoc(doc(db, 'publicProfiles/cyclist-a'), {
        displayName: 'Cyclist A',
        isPublic: true,
        followersCount: 0,
        followingCount: 0,
        routesPublicCount: 0,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('rechaza crear un perfil público para otra UID o añadir campos de suplantación', async () => {
    const db = registeredContext('attacker').firestore()
    await assertFails(
      setDoc(doc(db, 'publicProfiles/victim'), {
        displayName: 'Victim',
        email: 'victim@example.invalid',
        isPublic: true,
        followersCount: 0,
        followingCount: 0,
        routesPublicCount: 0,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('rechaza inicializar followingCount con un valor inventado y conserva privado el stub', async () => {
    const ownerDb = registeredContext('cyclist-a').firestore()
    await assertFails(
      setDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        followingCount: 1,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertSucceeds(
      setDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        followingCount: 0,
        updatedAt: serverTimestamp(),
      }),
    )

    const readerDb = registeredContext('cyclist-b').firestore()
    await assertFails(getDocFromServer(doc(readerDb, 'publicProfiles/cyclist-a')))

    const attackerDb = registeredContext('attacker').firestore()
    await assertFails(
      setDoc(doc(attackerDb, 'publicProfiles/victim'), {
        followingCount: 1,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('bloquea la promoción de plan, la escritura de entitlements y el fraude de cuota', async () => {
    await seed('users/cyclist-a', {
      uid: 'cyclist-a',
      email: 'cyclist-a@example.invalid',
      displayName: 'Cyclist A',
      plan: 'free',
      usage: {
        routesCreatedThisMonth: 0,
        routesSaved: 0,
        monthKey: '2026-10',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    const db = registeredContext('cyclist-a').firestore()

    await assertFails(updateDoc(doc(db, 'users/cyclist-a'), { plan: 'premium' }))
    await assertFails(
      setDoc(doc(db, 'subscriptions/cyclist-a'), {
        plan: 'premium',
        status: 'active',
      }),
    )
    await assertFails(
      updateDoc(doc(db, 'users/cyclist-a'), {
        'usage.routesSaved': 99,
        'usage.lastRouteMutationRouteId': 'forged-route',
      }),
    )
  })

  it('permite seguir atomicamente a alguien sin perfil, sin hacerlo público', async () => {
    const db = registeredContext('follower-a').firestore()
    const batch = writeBatch(db)
    batch.set(doc(db, 'follows/follower-a/following/target-b'), {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: serverTimestamp(),
    })
    batch.set(doc(db, 'follows/target-b/followers/follower-a'), {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: serverTimestamp(),
    })
    batch.set(doc(db, 'publicProfiles/follower-a'), privateStub())
    batch.set(doc(db, 'publicProfiles/target-b'), {
      followersCount: 1,
      followingCount: 0,
      routesPublicCount: 0,
      isPublic: false,
      displayName: null,
      photoURL: null,
      bio: '',
      updatedAt: serverTimestamp(),
    })

    await assertSucceeds(batch.commit())
    await assertSucceeds(getDoc(doc(db, 'publicProfiles/target-b')))
  })

  it('rechaza un stub ajeno con campos extra o sin relaciones de follow', async () => {
    const db = registeredContext('attacker').firestore()
    await assertFails(
      setDoc(doc(db, 'publicProfiles/victim'), {
        followersCount: 1,
        followingCount: 0,
        routesPublicCount: 0,
        isPublic: false,
        displayName: null,
        photoURL: null,
        bio: '',
        email: 'spoof@example.invalid',
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('permite aumentar followersCount solo con ambos edges en el mismo batch', async () => {
    await seed('publicProfiles/target-b', {
      displayName: 'Target B',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    const db = registeredContext('follower-a').firestore()
    const batch = writeBatch(db)
    batch.set(doc(db, 'follows/follower-a/following/target-b'), {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: serverTimestamp(),
    })
    batch.set(doc(db, 'follows/target-b/followers/follower-a'), {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: serverTimestamp(),
    })
    batch.update(doc(db, 'publicProfiles/target-b'), {
      followersCount: 1,
      updatedAt: serverTimestamp(),
    })
    batch.set(doc(db, 'publicProfiles/follower-a'), privateStub())

    await assertSucceeds(batch.commit())
  })

  it('rechaza falsificar followersCount sin crear la relación de follow', async () => {
    await seed('publicProfiles/target-b', {
      displayName: 'Target B',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    const db = registeredContext('attacker').firestore()
    await assertFails(
      updateDoc(doc(db, 'publicProfiles/target-b'), {
        followersCount: 900,
        updatedAt: serverTimestamp(),
      }),
    )
  })


  it('impide cambiar el propietario de una actividad existente', async () => {
    await seed('activities/activity-a', {
      userId: 'cyclist-a',
      isPublic: true,
      title: 'Activity A',
    })
    const db = registeredContext('cyclist-a').firestore()
    await assertFails(
      updateDoc(doc(db, 'activities/activity-a'), { userId: 'cyclist-b' }),
    )
  })

  it('impide cambiar el propietario de un segmento o reto existente', async () => {
    await seed('segments/segment-a', {
      createdBy: 'cyclist-a',
      isPublic: true,
      title: 'Segment A',
    })
    await seed('challenges/challenge-a', {
      createdBy: 'cyclist-a',
      isPublic: true,
      title: 'Challenge A',
    })
    const db = registeredContext('cyclist-a').firestore()
    await assertFails(
      updateDoc(doc(db, 'segments/segment-a'), { createdBy: 'cyclist-b' }),
    )
    await assertFails(
      updateDoc(doc(db, 'challenges/challenge-a'), { createdBy: 'cyclist-b' }),
    )
  })

  it('mantiene de solo lectura los esfuerzos y puntuaciones públicas no verificadas', async () => {
    const db = registeredContext('cyclist-a').firestore()
    await assertFails(
      setDoc(doc(collection(db, 'segmentEfforts')), {
        userId: 'cyclist-a',
        segmentId: 'segment-a',
        durationSeconds: 1,
        recordedAt: new Date().toISOString(),
      }),
    )
    await assertFails(
      setDoc(doc(db, 'challengeEntries/entry-a'), {
        userId: 'cyclist-a',
        challengeId: 'challenge-a',
        value: 999999,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      setDoc(doc(db, 'rankings/global/entries/cyclist-a'), {
        userId: 'cyclist-a',
        score: 999999,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('solo permite al titular cambiar la privacidad de su perfil', async () => {
    await seed('publicProfiles/cyclist-a', {
      displayName: 'Cyclist A',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    const ownerDb = registeredContext('cyclist-a').firestore()
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        isPublic: false,
        updatedAt: serverTimestamp(),
      }),
    )
    const otherDb = registeredContext('cyclist-b').firestore()
    await assertFails(
      updateDoc(doc(otherDb, 'publicProfiles/cyclist-a'), { isPublic: true }),
    )
  })

  it('foto de perfil y portada: solo el titular, solo imágenes comprimidas', async () => {
    await seed('publicProfiles/cyclist-a', {
      displayName: 'Cyclist A',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    const ownerDb = registeredContext('cyclist-a').firestore()
    const otherDb = registeredContext('cyclist-b').firestore()
    const tinyWebp = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), { avatar: tinyWebp, updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), { avatar: null, updatedAt: serverTimestamp() }),
    )
    await assertFails(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        avatar: 'https://evil.example/tracker.png',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        avatar: `data:image/webp;base64,${'A'.repeat(41000)}`,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(otherDb, 'publicProfiles/cyclist-a'), { avatar: tinyWebp, updatedAt: serverTimestamp() }),
    )

    await assertSucceeds(
      setDoc(doc(ownerDb, 'profileMedia/cyclist-a'), { banner: tinyWebp, updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(getDocFromServer(doc(testEnv.unauthenticatedContext().firestore(), 'profileMedia/cyclist-a')))
    await assertFails(
      setDoc(doc(otherDb, 'profileMedia/cyclist-a'), { banner: tinyWebp, updatedAt: serverTimestamp() }),
    )
    await assertFails(
      setDoc(doc(ownerDb, 'profileMedia/cyclist-a'), {
        banner: tinyWebp,
        extra: true,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      setDoc(doc(anonymousContext('cyclist-a').firestore(), 'profileMedia/cyclist-a'), {
        banner: tinyWebp,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('extras del perfil: redes como id/usuario, bici, logros, ruta fijada y visibilidad', async () => {
    await seed('publicProfiles/cyclist-a', {
      displayName: 'Cyclist A',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    const ownerDb = registeredContext('cyclist-a').firestore()
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        links: { strava: 'app:JYMjnMtOI8b', instagram: 'ray.vega' },
        bike: { model: 'Canyon Endurace' },
        milestones: ['first_ride', 'km_100'],
        featuredRouteId: 'route-1',
        discoverable: false,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        links: { strava: 'https://evil.example' },
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        links: { website: 'https://evil.example' },
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(registeredContext('cyclist-b').firestore(), 'publicProfiles/cyclist-a'), {
        discoverable: true,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('las salidas importadas de Strava no se pueden hacer públicas', async () => {
    await seed('activities/act-strava', { userId: 'cyclist-a', source: 'strava', isPublic: false, title: 'S' })
    await seed('activities/act-gps', { userId: 'cyclist-a', source: 'gps', isPublic: false, title: 'G' })
    const ownerDb = registeredContext('cyclist-a').firestore()
    await assertFails(updateDoc(doc(ownerDb, 'activities/act-strava'), { isPublic: true }))
    await assertFails(updateDoc(doc(ownerDb, 'activities/act-strava'), { source: 'gps', isPublic: true }))
    await assertSucceeds(updateDoc(doc(ownerDb, 'activities/act-strava'), { title: 'Mi salida' }))
    await assertSucceeds(updateDoc(doc(ownerDb, 'activities/act-gps'), { isPublic: true }))
    await assertFails(
      setDoc(doc(ownerDb, 'activities/new-strava'), { userId: 'cyclist-a', source: 'strava', isPublic: true }),
    )
  })

  it('permite dejar de seguir atomicamente sin modificar el contador derivado', async () => {
    await seed('publicProfiles/follower-a', {
      displayName: 'Follower A',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    await seed('publicProfiles/target-b', {
      displayName: 'Target B',
      isPublic: true,
      followersCount: 1,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    await seed('follows/follower-a/following/target-b', {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: new Date(),
    })
    await seed('follows/target-b/followers/follower-a', {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: new Date(),
    })

    const db = registeredContext('follower-a').firestore()
    const batch = writeBatch(db)
    batch.delete(doc(db, 'follows/follower-a/following/target-b'))
    batch.delete(doc(db, 'follows/target-b/followers/follower-a'))
    batch.update(doc(db, 'publicProfiles/target-b'), {
      followersCount: 0,
      updatedAt: serverTimestamp(),
    })

    await assertSucceeds(batch.commit())
  })

  it('permite dejar de seguir en un perfil legado cuyo followersCount falta', async () => {
    await seed('publicProfiles/follower-a', {
      displayName: 'Follower A',
      isPublic: true,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    await seed('publicProfiles/target-b', {
      displayName: 'Legacy Target B',
      isPublic: true,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    await seed('follows/follower-a/following/target-b', {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: new Date(),
    })
    await seed('follows/target-b/followers/follower-a', {
      followerId: 'follower-a',
      followeeId: 'target-b',
      createdAt: new Date(),
    })

    const db = registeredContext('follower-a').firestore()
    const batch = writeBatch(db)
    batch.delete(doc(db, 'follows/follower-a/following/target-b'))
    batch.delete(doc(db, 'follows/target-b/followers/follower-a'))
    batch.update(doc(db, 'publicProfiles/target-b'), {
      followersCount: 0,
      updatedAt: serverTimestamp(),
    })

    await assertSucceeds(batch.commit())
  })

  it('aplica las transiciones público/privado de rutas y perfiles a otros lectores', async () => {
    await seed('routes/route-a', {
      userId: 'cyclist-a',
      isPublic: false,
      title: 'Private route',
    })
    await seed('publicProfiles/cyclist-a', {
      displayName: 'Cyclist A',
      isPublic: false,
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      updatedAt: new Date(),
    })
    const ownerDb = registeredContext('cyclist-a').firestore()
    const readerDb = registeredContext('cyclist-b').firestore()

    await assertFails(getDocFromServer(doc(readerDb, 'routes/route-a')))
    await assertFails(getDocFromServer(doc(readerDb, 'publicProfiles/cyclist-a')))

    await assertSucceeds(
      updateDoc(doc(ownerDb, 'routes/route-a'), {
        isPublic: true,
        routeSegments: [{
          id: 'leg:start:end',
          fromWaypointId: 'start',
          toWaypointId: 'end',
          mode: 'manual',
          geometry: {
            type: 'LineString',
            coordinates: [
              { lng: -3.7, lat: 40.4 },
              { lng: -3.69, lat: 40.41 },
            ],
          },
        }],
        updatedAt: serverTimestamp(),
      }),
    )
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        isPublic: true,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertSucceeds(getDocFromServer(doc(readerDb, 'routes/route-a')))
    await assertSucceeds(getDocFromServer(doc(readerDb, 'publicProfiles/cyclist-a')))
    await assertFails(
      updateDoc(doc(readerDb, 'routes/route-a'), {
        routeSegments: [],
        updatedAt: serverTimestamp(),
      }),
    )

    await assertSucceeds(
      updateDoc(doc(ownerDb, 'routes/route-a'), {
        isPublic: false,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'publicProfiles/cyclist-a'), {
        isPublic: false,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(getDocFromServer(doc(readerDb, 'routes/route-a')))
    await assertFails(getDocFromServer(doc(readerDb, 'publicProfiles/cyclist-a')))
  })

  it('permite leer enlaces compartidos públicos pero impide transferir su propiedad', async () => {
    await seed('routeShares/share-a', {
      userId: 'cyclist-a',
      title: 'Shared route',
    })
    const ownerDb = registeredContext('cyclist-a').firestore()
    const readerDb = registeredContext('cyclist-b').firestore()

    await assertSucceeds(getDocFromServer(doc(readerDb, 'routeShares/share-a')))
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'routeShares/share-a'), {
        userId: 'cyclist-a',
        title: 'Updated shared route',
      }),
    )
    await assertFails(
      updateDoc(doc(ownerDb, 'routeShares/share-a'), { userId: 'cyclist-b' }),
    )
  })

  it('aplica la privacidad pública/privada de actividades sin permitir suplantación', async () => {
    await seed('activities/public-activity', {
      userId: 'cyclist-a',
      isPublic: true,
      title: 'Public activity',
    })
    await seed('activities/private-activity', {
      userId: 'cyclist-a',
      isPublic: false,
      title: 'Private activity',
    })
    const ownerDb = registeredContext('cyclist-a').firestore()
    const readerDb = registeredContext('cyclist-b').firestore()

    await assertSucceeds(getDocFromServer(doc(readerDb, 'activities/public-activity')))
    await assertFails(getDocFromServer(doc(readerDb, 'activities/private-activity')))
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'activities/private-activity'), {
        isPublic: true,
      }),
    )
    await assertSucceeds(getDocFromServer(doc(readerDb, 'activities/private-activity')))
  })

  it('permite dar y retirar un cheer solo con edge y contador atómicos', async () => {
    await seed('routes/route-a', {
      userId: 'route-owner',
      isPublic: true,
      title: 'Public route',
    })
    const db = registeredContext('cyclist-a').firestore()
    const edgeRef = doc(db, 'routeCheers/route-a/users/cyclist-a')
    const metaRef = doc(db, 'routeCheers/route-a')

    const add = writeBatch(db)
    add.set(edgeRef, { userId: 'cyclist-a', createdAt: serverTimestamp() })
    add.set(metaRef, { count: 1, updatedAt: serverTimestamp() })
    await assertSucceeds(add.commit())

    const remove = writeBatch(db)
    remove.delete(edgeRef)
    remove.update(metaRef, { count: 0, updatedAt: serverTimestamp() })
    await assertSucceeds(remove.commit())
  })

  it('rechaza falsificar cheers, crear edges aislados o dar cheers a rutas privadas', async () => {
    await seed('routes/public-route', {
      userId: 'route-owner',
      isPublic: true,
      title: 'Public route',
    })
    await seed('routes/private-route', {
      userId: 'route-owner',
      isPublic: false,
      title: 'Private route',
    })
    const db = registeredContext('cyclist-a').firestore()

    await assertFails(
      setDoc(doc(db, 'routeCheers/public-route'), {
        count: 500,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      setDoc(doc(db, 'routeCheers/public-route/users/cyclist-a'), {
        userId: 'cyclist-a',
        createdAt: serverTimestamp(),
      }),
    )

    const privateCheer = writeBatch(db)
    privateCheer.set(doc(db, 'routeCheers/private-route/users/cyclist-a'), {
      userId: 'cyclist-a',
      createdAt: serverTimestamp(),
    })
    privateCheer.set(doc(db, 'routeCheers/private-route'), {
      count: 1,
      updatedAt: serverTimestamp(),
    })
    await assertFails(privateCheer.commit())
  })

  it('impide que un usuario reescriba las relaciones de follow de otra persona', async () => {
    const db = registeredContext('attacker').firestore()
    await assertFails(deleteDoc(doc(db, 'follows/victim/following/target-b')))
  })
})

describe('Firestore Rules — S04 puertas abiertas en lectura', () => {
  it('sin cuenta lee una ruta pública pero no una privada', async () => {
    await seed('routes/public-route', { userId: 'cyclist-a', isPublic: true, title: 'Pública' })
    await seed('routes/private-route', { userId: 'cyclist-a', isPublic: false, title: 'Privada' })
    for (const db of [testEnv.unauthenticatedContext().firestore(), anonymousContext('anon').firestore()]) {
      await assertSucceeds(getDocFromServer(doc(db, 'routes/public-route')))
      await assertFails(getDocFromServer(doc(db, 'routes/private-route')))
    }
  })

  it('sin cuenta solo puede listar rutas filtrando por isPublic == true', async () => {
    await seed('routes/public-route', { userId: 'cyclist-a', isPublic: true, title: 'Pública' })
    await seed('routes/private-route', { userId: 'cyclist-a', isPublic: false, title: 'Privada' })
    const db = testEnv.unauthenticatedContext().firestore()
    await assertSucceeds(getDocs(query(collection(db, 'routes'), where('isPublic', '==', true))))
    await assertSucceeds(
      getDocs(
        query(collection(db, 'routes'), where('userId', '==', 'cyclist-a'), where('isPublic', '==', true)),
      ),
    )
    await assertFails(getDocs(query(collection(db, 'routes'), where('userId', '==', 'cyclist-a'))))
    await assertFails(getDocs(collection(db, 'routes')))
  })

  it('el titular sigue leyendo su ruta privada y otro registrado no', async () => {
    await seed('routes/private-route', { userId: 'cyclist-a', isPublic: false, title: 'Privada' })
    await assertSucceeds(getDocFromServer(doc(registeredContext('cyclist-a').firestore(), 'routes/private-route')))
    await assertFails(getDocFromServer(doc(registeredContext('cyclist-b').firestore(), 'routes/private-route')))
  })

  it('sin cuenta resuelve un enlace compartido solo si su ruta sigue pública', async () => {
    await seed('routes/public-route', { userId: 'cyclist-a', isPublic: true, title: 'Pública' })
    await seed('routes/now-private', { userId: 'cyclist-a', isPublic: false, title: 'Ya privada' })
    await seed('routeShares/slug-public', { routeId: 'public-route', userId: 'cyclist-a' })
    await seed('routeShares/slug-stale', { routeId: 'now-private', userId: 'cyclist-a', geometry: [] })
    await seed('routeShares/slug-orphan', { routeId: 'missing-route', userId: 'cyclist-a' })
    await seed('routeShares/slug-legacy', { userId: 'cyclist-a', title: 'Sin routeId' })
    const db = testEnv.unauthenticatedContext().firestore()
    await assertSucceeds(getDocFromServer(doc(db, 'routeShares/slug-public')))
    await assertFails(getDocFromServer(doc(db, 'routeShares/slug-stale')))
    await assertFails(getDocFromServer(doc(db, 'routeShares/slug-orphan')))
    await assertFails(getDocFromServer(doc(db, 'routeShares/slug-legacy')))
    await assertFails(getDocs(collection(db, 'routeShares')))
    // Las cuentas registradas conservan el comportamiento anterior.
    await assertSucceeds(getDocFromServer(doc(registeredContext('cyclist-b').firestore(), 'routeShares/slug-legacy')))
  })

  it('sin cuenta lee perfiles públicos pero no perfiles privados ni stubs', async () => {
    await seed('publicProfiles/public-cyclist', { isPublic: true, displayName: 'Pública' })
    await seed('publicProfiles/private-cyclist', { isPublic: false, displayName: 'Privada' })
    await seed('publicProfiles/stub-cyclist', {
      followersCount: 0,
      followingCount: 0,
      routesPublicCount: 0,
      isPublic: false,
      displayName: null,
      photoURL: null,
      bio: '',
      updatedAt: new Date(),
    })
    const db = testEnv.unauthenticatedContext().firestore()
    await assertSucceeds(getDocFromServer(doc(db, 'publicProfiles/public-cyclist')))
    await assertFails(getDocFromServer(doc(db, 'publicProfiles/private-cyclist')))
    await assertFails(getDocFromServer(doc(db, 'publicProfiles/stub-cyclist')))
    await assertSucceeds(getDocs(query(collection(db, 'publicProfiles'), where('isPublic', '==', true))))
    await assertFails(getDocs(collection(db, 'publicProfiles')))
    await assertSucceeds(
      getDocFromServer(doc(registeredContext('cyclist-b').firestore(), 'publicProfiles/stub-cyclist')),
    )
  })

  it('sin cuenta lee actividades públicas pero no privadas', async () => {
    await seed('activities/public-activity', { userId: 'cyclist-a', isPublic: true, title: 'Pública' })
    await seed('activities/private-activity', { userId: 'cyclist-a', isPublic: false, title: 'Privada' })
    const db = testEnv.unauthenticatedContext().firestore()
    await assertSucceeds(getDocFromServer(doc(db, 'activities/public-activity')))
    await assertFails(getDocFromServer(doc(db, 'activities/private-activity')))
    await assertSucceeds(
      getDocFromServer(doc(registeredContext('cyclist-a').firestore(), 'activities/private-activity')),
    )
    await assertFails(
      getDocFromServer(doc(registeredContext('cyclist-b').firestore(), 'activities/private-activity')),
    )
  })

  it('sin cuenta no puede escribir rutas, perfiles, actividades ni enlaces', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    await assertFails(setDoc(doc(db, 'routes/new-route'), { userId: 'x', isPublic: true, title: 'X' }))
    await assertFails(setDoc(doc(db, 'routeShares/new-slug'), { userId: 'x', routeId: 'new-route' }))
    await assertFails(setDoc(doc(db, 'publicProfiles/x'), { isPublic: true, displayName: 'X' }))
    await assertFails(setDoc(doc(db, 'activities/new-activity'), { userId: 'x', isPublic: true }))
  })
})

describe('Firestore Rules — S06 embudo de negocio', () => {
  it('businessEvents no se puede leer ni escribir desde clientes', async () => {
    await seed('businessEvents/signup_cyclist-a', { type: 'signup', uid: 'cyclist-a' })
    const anon = testEnv.unauthenticatedContext().firestore()
    const owner = registeredContext('cyclist-a').firestore()
    await assertFails(getDocFromServer(doc(anon, 'businessEvents/signup_cyclist-a')))
    await assertFails(getDocFromServer(doc(owner, 'businessEvents/signup_cyclist-a')))
    await assertFails(getDocs(collection(owner, 'businessEvents')))
    await assertFails(setDoc(doc(owner, 'businessEvents/signup_cyclist-a'), { type: 'signup', uid: 'cyclist-a' }))
    await assertFails(setDoc(doc(owner, 'businessEvents/fake'), { type: 'payment_succeeded', amountCents: 1 }))
  })
})

describe('Firestore Rules — S08 tarjeta regalo', () => {
  it('giftCards y giftCheckoutSessions no se pueden leer ni escribir desde clientes', async () => {
    await seed('giftCards/PM-ABCD-EFGH-JKMN', { code: 'PM-ABCD-EFGH-JKMN', status: 'issued', buyerUid: 'cyclist-a' })
    await seed('giftCheckoutSessions/cs_live_123', { code: 'PM-ABCD-EFGH-JKMN' })
    const anon = testEnv.unauthenticatedContext().firestore()
    const buyer = registeredContext('cyclist-a').firestore()
    await assertFails(getDocFromServer(doc(anon, 'giftCards/PM-ABCD-EFGH-JKMN')))
    await assertFails(getDocFromServer(doc(buyer, 'giftCards/PM-ABCD-EFGH-JKMN')))
    await assertFails(getDocs(collection(buyer, 'giftCards')))
    await assertFails(getDocFromServer(doc(buyer, 'giftCheckoutSessions/cs_live_123')))
    await assertFails(setDoc(doc(buyer, 'giftCards/PM-0000-0000-0000'), { status: 'issued' }))
    await assertFails(setDoc(doc(buyer, 'giftCards/PM-ABCD-EFGH-JKMN'), { status: 'redeemed', redeemedBy: 'cyclist-a' }))
  })

  it('el dueño no puede alargarse la fecha fin de Premium del regalo', async () => {
    await seed('subscriptions/cyclist-a', { userId: 'cyclist-a', plan: 'free', status: 'canceled' })
    const owner = registeredContext('cyclist-a').firestore()
    await assertSucceeds(getDocFromServer(doc(owner, 'subscriptions/cyclist-a')))
    await assertFails(setDoc(doc(owner, 'subscriptions/cyclist-a'), { giftPremiumUntil: new Date('2099-01-01') }, { merge: true }))
  })
})

describe('Firestore Rules — A05 compras de Play sin verificar', () => {
  it('playUnverified no se puede leer ni escribir desde clientes', async () => {
    await seed('playUnverified/abc', { tokenKey: 'abc', productId: 'pedalmap_premium', reason: 'not_linked', status: 'pending' })
    const anon = testEnv.unauthenticatedContext().firestore()
    const owner = registeredContext('cyclist-a').firestore()
    await assertFails(getDocFromServer(doc(anon, 'playUnverified/abc')))
    await assertFails(getDocFromServer(doc(owner, 'playUnverified/abc')))
    await assertFails(getDocs(collection(owner, 'playUnverified')))
    await assertFails(setDoc(doc(owner, 'playUnverified/abc'), { status: 'resolved' }, { merge: true }))
    await assertFails(deleteDoc(doc(owner, 'playUnverified/abc')))
  })
})

describe('Firestore Rules — S10 emails de ciclo de vida', () => {
  it('lifecycleEmails no se puede leer ni escribir desde clientes', async () => {
    await seed('lifecycleEmails/cyclist-a_welcome_once', { uid: 'cyclist-a', kind: 'welcome', key: 'once' })
    const anon = testEnv.unauthenticatedContext().firestore()
    const owner = registeredContext('cyclist-a').firestore()
    await assertFails(getDocFromServer(doc(anon, 'lifecycleEmails/cyclist-a_welcome_once')))
    await assertFails(getDocFromServer(doc(owner, 'lifecycleEmails/cyclist-a_welcome_once')))
    await assertFails(getDocs(collection(owner, 'lifecycleEmails')))
    // Borrar su registro permitiría volver a recibir un correo ya enviado.
    await assertFails(deleteDoc(doc(owner, 'lifecycleEmails/cyclist-a_welcome_once')))
    await assertFails(setDoc(doc(owner, 'lifecycleEmails/cyclist-a_winback_sub_1'), { uid: 'cyclist-a' }))
  })

  it('el dueño puede darse de baja de los correos de ciclo de vida', async () => {
    await seed('users/cyclist-a', { uid: 'cyclist-a', email: 'a@example.com', plan: 'free', notifications: { followAlertsEmail: true } })
    const owner = registeredContext('cyclist-a').firestore()
    await assertSucceeds(
      setDoc(doc(owner, 'users/cyclist-a'), { notifications: { followAlertsEmail: true, lifecycleEmails: false } }, { merge: true }),
    )
  })

  it('el dueño puede guardar su idioma para los correos, solo con valores conocidos', async () => {
    await seed('users/cyclist-a', { uid: 'cyclist-a', email: 'a@example.com', plan: 'free' })
    const owner = registeredContext('cyclist-a').firestore()
    await assertSucceeds(setDoc(doc(owner, 'users/cyclist-a'), { locale: 'fr' }, { merge: true }))
    await assertFails(setDoc(doc(owner, 'users/cyclist-a'), { locale: 'xx' }, { merge: true }))
    const other = registeredContext('cyclist-b').firestore()
    await assertFails(setDoc(doc(other, 'users/cyclist-a'), { locale: 'en' }, { merge: true }))
  })
})

describe('Firestore Rules — S12 prueba inversa', () => {
  it('reverseTrials no se puede leer ni escribir desde clientes', async () => {
    await seed('reverseTrials/cyclist-a', { uid: 'cyclist-a' })
    const anon = testEnv.unauthenticatedContext().firestore()
    const owner = registeredContext('cyclist-a').firestore()
    await assertFails(getDocFromServer(doc(anon, 'reverseTrials/cyclist-a')))
    await assertFails(getDocFromServer(doc(owner, 'reverseTrials/cyclist-a')))
    await assertFails(deleteDoc(doc(owner, 'reverseTrials/cyclist-a')))
    await assertFails(setDoc(doc(owner, 'reverseTrials/cyclist-b'), { uid: 'cyclist-b' }))
  })

  it('nadie puede alargarse la prueba escribiendo su suscripción', async () => {
    await seed('subscriptions/cyclist-a', { userId: 'cyclist-a', plan: 'free' })
    const owner = registeredContext('cyclist-a').firestore()
    await assertSucceeds(getDocFromServer(doc(owner, 'subscriptions/cyclist-a')))
    await assertFails(
      setDoc(doc(owner, 'subscriptions/cyclist-a'), { trialPremiumUntil: new Date('2099-01-01') }, { merge: true }),
    )
  })
})

describe('Firestore Rules — denuncias y bloqueos (UGC)', () => {
  const report = (over: Record<string, unknown> = {}) => ({
    reporterId: 'cyclist-a',
    targetType: 'route',
    targetId: 'route-1',
    targetOwnerId: 'cyclist-b',
    reason: 'spam',
    details: '',
    status: 'open',
    createdAt: serverTimestamp(),
    ...over,
  })

  it('una cuenta puede denunciar contenido ajeno pero nadie puede leer las denuncias', async () => {
    const a = registeredContext('cyclist-a').firestore()
    const anon = testEnv.unauthenticatedContext().firestore()
    await assertSucceeds(setDoc(doc(a, 'contentReports/r1'), report()))
    await assertFails(getDocFromServer(doc(a, 'contentReports/r1')))
    await assertFails(getDocs(collection(a, 'contentReports')))
    await assertFails(setDoc(doc(anon, 'contentReports/r2'), report()))
    await assertFails(setDoc(doc(a, 'contentReports/r3'), report({ reporterId: 'cyclist-b' })))
    await assertFails(setDoc(doc(a, 'contentReports/r4'), report({ reason: 'whatever' })))
    await assertFails(setDoc(doc(a, 'contentReports/r5'), report({ status: 'resolved' })))
    await assertFails(setDoc(doc(a, 'contentReports/r6'), report({ targetOwnerId: 'cyclist-a' })))
    await assertFails(setDoc(doc(a, 'contentReports/r7'), report({ extra: true })))
  })

  it('solo el dueño gestiona su lista de bloqueados', async () => {
    const a = registeredContext('cyclist-a').firestore()
    const b = registeredContext('cyclist-b').firestore()
    const blockDoc = { blockedUid: 'cyclist-b', createdAt: serverTimestamp() }
    await assertSucceeds(setDoc(doc(a, 'blocks/cyclist-a/users/cyclist-b'), blockDoc))
    await assertSucceeds(getDocs(collection(a, 'blocks/cyclist-a/users')))
    await assertFails(getDocs(collection(b, 'blocks/cyclist-a/users')))
    await assertFails(setDoc(doc(b, 'blocks/cyclist-a/users/cyclist-c'), { blockedUid: 'cyclist-c', createdAt: serverTimestamp() }))
    await assertFails(setDoc(doc(a, 'blocks/cyclist-a/users/cyclist-a'), { blockedUid: 'cyclist-a', createdAt: serverTimestamp() }))
    await assertSucceeds(deleteDoc(doc(a, 'blocks/cyclist-a/users/cyclist-b')))
  })
})
