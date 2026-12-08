import { Capacitor, registerPlugin } from '@capacitor/core'

interface NativePrintPlugin {
  print(options: { jobName: string }): Promise<void>
}

const NativePrint = registerPlugin<NativePrintPlugin>('NativePrint')

/**
 * Imprime la página actual. En la app Android, window.print() no hace nada dentro
 * del WebView, así que abre el diálogo de impresión del sistema (imprimir o guardar PDF).
 */
export async function printPage(jobName = 'PedalMap'): Promise<void> {
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    try {
      await NativePrint.print({ jobName })
      return
    } catch {
      // Si el plugin no está (versión antigua), probamos el método de la web.
    }
  }
  window.print()
}
