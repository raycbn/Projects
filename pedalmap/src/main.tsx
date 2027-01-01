import './lib/zodCspConfig'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import '@/styles/index.css'
import App from '@/App'
import { rememberCampaignFromUrl } from '@/lib/businessFunnel'
import { initLocale, isLocaleLoaded, whenLocaleReady } from '@/i18n/i18n'
import { installStaleChunkReload } from '@/lib/staleChunkReload'

initLocale()
installStaleChunkReload()

rememberCampaignFromUrl(window.location.search)

function renderApp() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// En español se pinta ya; en otro idioma se espera a su catálogo (máx. 1,5 s) para no
// enseñar la interfaz en español y cambiarla a los pocos milisegundos.
if (isLocaleLoaded()) renderApp()
else void whenLocaleReady().then(renderApp)

// Native only: light status-bar icons on PedalMap's dark brand and dismiss the
// splash screen once the first frame is painted. No-op on web (PWA).
const IS_NATIVE = Capacitor.isNativePlatform()
if (IS_NATIVE) document.documentElement.classList.add('native')

if (Capacitor.getPlatform() === 'android') {
  void (async () => {
    // La barra de estado la ajusta <NativeChrome /> según la pantalla.
    try {
      const { SplashScreen } = await import('@capacitor/splash-screen')
      await SplashScreen.hide()
    } catch {
      /* splash optional */
    }
  })()
}

const CANONICAL_HOSTS = new Set(['pedalmap.es', 'localhost', '127.0.0.1'])

// En la app los ficheros vienen del propio APK: un service worker serviría
// versiones viejas tras actualizar desde Play. Se desinstala si quedó alguno.
if (IS_NATIVE && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((regs) => {
    for (const reg of regs) void reg.unregister()
  })
}

if (!IS_NATIVE && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Never install a SW on legacy Firebase hosts — it would fight the apex redirect.
    if (!CANONICAL_HOSTS.has(location.hostname)) {
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) void reg.unregister()
      })
      return
    }
    void navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Pull the SW that bypasses /__/auth as soon as possible.
        void reg.update()
      })
      .catch((err) => {
        console.warn('[sw]', err)
      })
  })
}
