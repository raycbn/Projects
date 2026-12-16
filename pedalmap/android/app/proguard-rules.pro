# Reglas de R8 para la AAB de release (A02).
# Capacitor, Play Billing, Firebase y AndroidX traen sus propias reglas (consumer rules);
# aquí solo va lo que depende de nuestro código. Lo comprueba scripts/android-release.test.ts.

# Trazas legibles en Play Console y Crashlytics (con el mapping.txt de cada versión).
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions
-renamesourcefileattribute SourceFile

# Plugins nativos de PedalMap: el puente de Capacitor los busca por nombre y anotaciones
# (@CapacitorPlugin, @PluginMethod, @ActivityCallback, @PermissionCallback). Se conservan enteros.
-keep class com.pedalmap.app.plugins.** { *; }
-keep public class * extends com.getcapacitor.Plugin { *; }
-keep class com.getcapacitor.** { *; }

# Actividad, widget y lectores de GPX los instancia Android desde el manifest.
-keep class com.pedalmap.app.MainActivity { *; }
-keep class com.pedalmap.app.RouteWidgetProvider { *; }
-keep class com.pedalmap.app.GpxContentReader { *; }
-keep class com.pedalmap.app.GpxIntentValidator { *; }

# Interfaces JavaScript del WebView (puente de Capacitor).
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Cordova (capa de compatibilidad de Capacitor).
-keep class org.apache.cordova.** { *; }
-dontwarn org.apache.cordova.**

# Play Billing: los modelos se leen por reflexión al convertir a JSON.
-keep class com.android.billingclient.api.** { *; }

# Health Connect (plugin en Kotlin con corrutinas).
-keep class androidx.health.connect.client.** { *; }
-dontwarn androidx.health.connect.client.**

# Excepciones propias legibles en los informes de fallos.
-keep public class * extends java.lang.Exception
