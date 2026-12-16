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
