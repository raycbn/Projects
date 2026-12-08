import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isNativeApp } from '@/lib/platform'

/**
 * Ajusta la barra de estado de Android según la pantalla: iconos oscuros sobre
 * la cabecera clara de PedalMap y claros sobre la cabecera oscura de Fuel.
 * Con edge-to-edge (Android 15+) el color de fondo lo pone la propia web.
 */
export function NativeChrome() {
  const { pathname } = useLocation()
  const onFuel = pathname.startsWith('/fuel')

  useEffect(() => {
    if (!isNativeApp()) return
    void (async () => {
      try {
        const { StatusBar, Style } = await import('@capacitor/status-bar')
        // Style.Light = iconos oscuros (fondo claro); Style.Dark = iconos claros.
        await StatusBar.setStyle({ style: onFuel ? Style.Dark : Style.Light })
        await StatusBar.setBackgroundColor({ color: onFuel ? '#16241f' : '#f1f7f3' })
      } catch {
        /* barra de estado opcional */
      }
    })()
  }, [onFuel])

  return null
}
