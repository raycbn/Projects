package com.pedalmap.app.plugins

import android.content.Intent
import android.os.Build
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseRouteResult
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.pedalmap.app.BuildConfig
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.temporal.ChronoUnit

/**
 * Health Connect: lee las salidas en bici (con su recorrido) que otras apps del móvil
 * guardan en Health Connect (Samsung Health, Fitbit, apps de ciclismo…) para importarlas.
 *
 * Los permisos de salud solo se declaran en el manifest cuando la app se compila con
 * -PhealthConnect=true (requiere la declaración de Health Connect en Play Console);
 * sin ellos, isAvailable() devuelve declared=false y la web oculta la opción.
 */
@CapacitorPlugin(name = "HealthConnect")
class HealthConnectPlugin : Plugin() {

  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

  private val permissions = setOf(
    HealthPermission.getReadPermission(ExerciseSessionRecord::class),
    "android.permission.health.READ_EXERCISE_ROUTES",
  )

  private val cyclingTypes = setOf(ExerciseSessionRecord.EXERCISE_TYPE_BIKING)

  private fun sdkStatus(): Int =
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) HealthConnectClient.SDK_UNAVAILABLE
    else HealthConnectClient.getSdkStatus(context)

  private fun client(): HealthConnectClient? =
    if (sdkStatus() == HealthConnectClient.SDK_AVAILABLE) HealthConnectClient.getOrCreate(context) else null

  @PluginMethod
  fun isAvailable(call: PluginCall) {
    val status = when (sdkStatus()) {
      HealthConnectClient.SDK_AVAILABLE -> "available"
      HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "update_required"
      else -> "unavailable"
    }
    val c = client()
    if (c == null || !BuildConfig.HEALTH_CONNECT) {
      call.resolve(JSObject().put("status", status).put("declared", BuildConfig.HEALTH_CONNECT).put("granted", false))
      return
    }
    scope.launch {
      try {
        val granted = c.permissionController.getGrantedPermissions().containsAll(permissions)
        call.resolve(JSObject().put("status", status).put("declared", true).put("granted", granted))
      } catch (e: Exception) {
        call.reject("No se pudo consultar Health Connect", e)
      }
    }
  }

  @PluginMethod
  fun requestHealthPermissions(call: PluginCall) {
    if (!BuildConfig.HEALTH_CONNECT || client() == null) {
      call.reject("Health Connect no está disponible en esta versión de la app")
      return
    }
    val intent = PermissionController.createRequestPermissionResultContract().createIntent(context, permissions)
    startActivityForResult(call, intent, "permissionResult")
  }

  @ActivityCallback
  private fun permissionResult(call: PluginCall, result: ActivityResult) {
    val granted = PermissionController.createRequestPermissionResultContract()
      .parseResult(result.resultCode, result.data ?: Intent())
    call.resolve(JSObject().put("granted", granted.containsAll(permissions)))
  }

  /** Sesiones de ciclismo de los últimos `sinceDays` días (máx. 30 sin permiso de historial). */
  @PluginMethod
  fun listCyclingSessions(call: PluginCall) {
    val c = client() ?: return call.reject("Health Connect no disponible")
    val days = (call.getInt("sinceDays") ?: 30).coerceIn(1, 30).toLong()
    scope.launch {
      try {
        val end = Instant.now()
        val response = c.readRecords(
          ReadRecordsRequest(
            ExerciseSessionRecord::class,
            timeRangeFilter = TimeRangeFilter.between(end.minus(days, ChronoUnit.DAYS), end),
          ),
        )
        val out = JSArray()
        response.records.filter { it.exerciseType in cyclingTypes }.forEach { s ->
          out.put(
            JSObject()
              .put("id", s.metadata.id)
              .put("title", s.title ?: "")
              .put("startTime", s.startTime.toString())
              .put("endTime", s.endTime.toString())
              .put("sourceApp", s.metadata.dataOrigin.packageName),
          )
        }
        call.resolve(JSObject().put("sessions", out))
      } catch (e: SecurityException) {
        call.reject("Falta el permiso de Health Connect", "permission_denied", e)
      } catch (e: Exception) {
        call.reject("No se pudieron leer las salidas", e)
      }
    }
  }

  /** Recorrido de una sesión: puntos lat/lng con altitud y hora. */
  @PluginMethod
  fun readSessionRoute(call: PluginCall) {
    val c = client() ?: return call.reject("Health Connect no disponible")
    val id = call.getString("id") ?: return call.reject("Falta el id de la sesión")
    scope.launch {
      try {
        val record = c.readRecord(ExerciseSessionRecord::class, id).record
        when (val route = record.exerciseRouteResult) {
          is ExerciseRouteResult.Data -> {
            val points = JSArray()
            route.exerciseRoute.route.forEach { p ->
              val o = JSObject()
                .put("lat", p.latitude)
                .put("lng", p.longitude)
                .put("time", p.time.toString())
              p.altitude?.let { o.put("ele", it.inMeters) }
              points.put(o)
            }
            call.resolve(JSObject().put("status", "ok").put("points", points))
          }
          is ExerciseRouteResult.ConsentRequired -> call.resolve(JSObject().put("status", "consent_required"))
          else -> call.resolve(JSObject().put("status", "no_route"))
        }
      } catch (e: SecurityException) {
        call.reject("Falta el permiso de Health Connect", "permission_denied", e)
      } catch (e: Exception) {
        call.reject("No se pudo leer el recorrido", e)
      }
    }
  }

  /** Abre Health Connect (o su ficha en Play si hay que instalarlo/actualizarlo). */
  @PluginMethod
  fun openSettings(call: PluginCall) {
    val intent = if (sdkStatus() == HealthConnectClient.SDK_AVAILABLE) {
      Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
    } else {
      Intent(Intent.ACTION_VIEW, android.net.Uri.parse("market://details?id=com.google.android.apps.healthdata"))
    }
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      activity.startActivity(intent)
      call.resolve()
    } catch (e: Exception) {
      call.reject("No se pudo abrir Health Connect", e)
    }
  }

}
