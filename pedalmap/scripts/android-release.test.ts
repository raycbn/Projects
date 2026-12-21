import appGradle from '../android/app/build.gradle?raw'
import rootGradle from '../android/build.gradle?raw'
import proguard from '../android/app/proguard-rules.pro?raw'
import manifest from '../android/app/src/main/AndroidManifest.xml?raw'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Fuera de la raíz de Vite: se lee del disco (los tests corren desde pedalmap/).
const workflow = readFileSync(resolve(process.cwd(), '../.github/workflows/pedalmap-android.yml'), 'utf8')

describe('AAB de release · R8 y Crashlytics (A02)', () => {
  it('activa R8 en release con nuestras reglas', () => {
    const release = appGradle.split('buildTypes {')[1] ?? ''
    expect(release).toMatch(/minifyEnabled true/)
    expect(release).toContain("'proguard-rules.pro'")
  })

  it('conserva los plugins de Capacitor, el puente JS y las líneas de las trazas', () => {
    expect(proguard).toMatch(/-keep class com\.pedalmap\.app\.plugins\.\*\* \{ \*; \}/)
    expect(proguard).toMatch(/-keep public class \* extends com\.getcapacitor\.Plugin/)
    expect(proguard).toContain('@android.webkit.JavascriptInterface <methods>;')
    expect(proguard).toMatch(/-keepattributes SourceFile,LineNumberTable/)
  })

  it('Crashlytics va apagado salvo -Pcrashlytics=true', () => {
    expect(appGradle).toMatch(/findProperty\('crashlytics'\) \?: 'false'/)
    expect(appGradle).toContain('crashlyticsCollectionEnabled: crashlyticsEnabled ? "true" : "false"')
    expect(appGradle).toContain('mappingFileUploadEnabled crashlyticsEnabled')
    expect(rootGradle).toContain('com.google.firebase:firebase-crashlytics-gradle')
    expect(manifest).toMatch(/firebase_crashlytics_collection_enabled"\s+android:value="\$\{crashlyticsCollectionEnabled\}"/)
    expect(workflow).toContain("CRASHLYTICS: ${{ vars.PEDALMAP_CRASHLYTICS || 'false' }}")
  })

  it('sube el archivo de desofuscación a Play con la AAB', () => {
    expect(workflow).toContain('mappingFile: Projects/pedalmap/android/app/build/outputs/mapping/release/mapping.txt')
  })
})

describe('Push nativas (A03)', () => {
  it('el plugin de push está en el proyecto Android', () => {
    const settings = readFileSync(resolve(process.cwd(), 'android/capacitor.settings.gradle'), 'utf8')
    const capBuild = readFileSync(resolve(process.cwd(), 'android/app/capacitor.build.gradle'), 'utf8')
    expect(settings).toContain("include ':capacitor-push-notifications'")
    expect(capBuild).toContain("implementation project(':capacitor-push-notifications')")
  })

  it('usa el canal «avisos» (el mismo que envía el Worker) y un icono monocromo', () => {
    expect(manifest).toMatch(/default_notification_channel_id"\s+android:value="avisos"/)
    expect(manifest).toContain('@drawable/ic_stat_pedalmap')
    expect(manifest).toContain('android.permission.POST_NOTIFICATIONS')
  })

  it('el flag va encendido en la prueba cerrada y apagado en producción salvo variable', () => {
    expect(workflow).toContain(
      "VITE_NATIVE_PUSH: ${{ vars.PEDALMAP_NATIVE_PUSH || (inputs.track != 'production' && 'true') || 'false' }}",
    )
  })
})

describe('Grabación en segundo plano (A04)', () => {
  const recManifest = readFileSync(resolve(process.cwd(), 'android/recording/src/main/AndroidManifest.xml'), 'utf8')
  const settings = readFileSync(resolve(process.cwd(), 'android/settings.gradle'), 'utf8')
  const mainActivity = readFileSync(
    resolve(process.cwd(), 'android/app/src/main/java/com/pedalmap/app/MainActivity.java'),
    'utf8',
  )

  it('el servicio es de tipo location y no pide ubicación en segundo plano', () => {
    expect(recManifest).toContain('android.permission.FOREGROUND_SERVICE_LOCATION')
    expect(recManifest).toMatch(/android:name="\.RecordingService"[\s\S]*android:foregroundServiceType="location"/)
    expect(recManifest).toContain('android:exported="false"')
    expect(recManifest).not.toMatch(/<uses-permission[^>]*ACCESS_BACKGROUND_LOCATION/)
    expect(manifest).not.toContain('FOREGROUND_SERVICE_LOCATION')
    expect(manifest).not.toContain('ACCESS_BACKGROUND_LOCATION')
  })

  it('solo entra en el AAB con -PrecordingService=true (variable del repositorio)', () => {
    expect(settings).toContain("include ':recording'")
    expect(appGradle).toMatch(/findProperty\('recordingService'\) \?: 'false'/)
    expect(appGradle).toMatch(/if \(recordingServiceEnabled\) \{\s*implementation project\(':recording'\)/)
    expect(workflow).toContain(
      "RECORDING_SERVICE: ${{ (github.event_name == 'pull_request' && 'true') || vars.PEDALMAP_RECORDING_SERVICE || 'false' }}",
    )
    expect(workflow).toContain('-PrecordingService="$RECORDING_SERVICE"')
  })

  it('la app registra el plugin y abre la grabación desde la notificación', () => {
    expect(mainActivity).toContain('ActivityRecorderPlugin.class')
    expect(mainActivity).toContain('return "/actividad?finalizar=1";')
  })
})

