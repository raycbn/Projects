package com.pedalmap.app.plugins;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * window.print() no hace nada dentro del WebView de Android.
 * Este plugin abre el diálogo de impresión del sistema con la página actual
 * (respeta las reglas @media print), desde el que se puede imprimir o «Guardar como PDF».
 */
@CapacitorPlugin(name = "NativePrint")
public class NativePrintPlugin extends Plugin {

  @PluginMethod
  public void print(PluginCall call) {
    final String jobName = call.getString("jobName", "PedalMap");
    getActivity().runOnUiThread(() -> {
      try {
        WebView webView = getBridge().getWebView();
        PrintManager printManager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
        if (printManager == null || webView == null) {
          call.reject("Impresión no disponible en este dispositivo");
          return;
        }
        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(jobName);
        PrintAttributes attributes = new PrintAttributes.Builder()
            .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
            .build();
        printManager.print(jobName, adapter, attributes);
        call.resolve();
      } catch (Exception e) {
        call.reject("No se pudo abrir la impresión", e);
      }
    });
  }
}
