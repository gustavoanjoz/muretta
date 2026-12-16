package com.zereboco.app.core.location

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Address as AndroidAddress
import android.location.Geocoder
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.CancellationSignal
import android.os.Looper
import androidx.core.content.ContextCompat
import com.zereboco.app.core.model.AddressDraft
import com.zereboco.app.core.model.GeoPoint
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.util.Locale
import java.util.concurrent.Executors
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.resume

/**
 * Localização e endereço sem Google Play Services e sem custo: LocationManager do Android
 * (rede/Wi-Fi primeiro, que é rápido e gasta pouca bateria) e o Geocoder do aparelho.
 * Aparelho sem Geocoder (alguns baratos e sem Google) → devolve null e a pessoa digita.
 */
@Singleton
class LocationService @Inject constructor(@ApplicationContext private val context: Context) {
    private val manager = context.getSystemService(LocationManager::class.java)
    private val executor = Executors.newSingleThreadExecutor()

    fun hasPermission(): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    fun isEnabled(): Boolean = manager != null && runCatching {
        manager.isProviderEnabled(LocationManager.NETWORK_PROVIDER) || manager.isProviderEnabled(LocationManager.GPS_PROVIDER)
    }.getOrDefault(false)

    /** Posição atual em até [timeoutMs]; usa a última conhecida se for recente (≤ 2 min). */
    @SuppressLint("MissingPermission")
    suspend fun currentPoint(timeoutMs: Long = 12_000): GeoPoint? {
        val lm = manager ?: return null
        if (!hasPermission()) return null
        val providers = listOf(LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER)
            .filter { runCatching { lm.isProviderEnabled(it) }.getOrDefault(false) }
        if (providers.isEmpty()) return null
        providers.firstNotNullOfOrNull { p -> runCatching { lm.getLastKnownLocation(p) }.getOrNull() }
            ?.takeIf { System.currentTimeMillis() - it.time < 120_000 }
            ?.let { return GeoPoint(it.latitude, it.longitude) }
        val fresh = withTimeoutOrNull(timeoutMs) { requestOne(lm, providers.first()) }
            ?: providers.firstNotNullOfOrNull { p -> runCatching { lm.getLastKnownLocation(p) }.getOrNull() }
        return fresh?.let { GeoPoint(it.latitude, it.longitude) }
    }

    @SuppressLint("MissingPermission")
    private suspend fun requestOne(lm: LocationManager, provider: String): Location? = suspendCancellableCoroutine { cont ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val signal = CancellationSignal()
            cont.invokeOnCancellation { signal.cancel() }
            lm.getCurrentLocation(provider, signal, executor) { location -> if (cont.isActive) cont.resume(location) }
        } else {
            val listener = object : LocationListener {
                override fun onLocationChanged(location: Location) {
                    lm.removeUpdates(this)
                    if (cont.isActive) cont.resume(location)
                }
                @Deprecated("API antiga") override fun onStatusChanged(provider: String?, status: Int, extras: android.os.Bundle?) = Unit
                override fun onProviderDisabled(provider: String) {
                    lm.removeUpdates(this)
                    if (cont.isActive) cont.resume(null)
                }
            }
            cont.invokeOnCancellation { lm.removeUpdates(listener) }
            @Suppress("DEPRECATION")
            lm.requestSingleUpdate(provider, listener, Looper.getMainLooper())
        }
    }

    /** Ponto → rua, bairro, cidade (para "Usar minha localização"). */
    suspend fun reverse(point: GeoPoint): AddressDraft? = geocode { geocoder, done ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            geocoder.getFromLocation(point.lat, point.lng, 1, object : Geocoder.GeocodeListener {
                override fun onGeocode(addresses: MutableList<AndroidAddress>) = done(addresses.firstOrNull())
                override fun onError(errorMessage: String?) = done(null)
            })
        } else {
            @Suppress("DEPRECATION")
            done(geocoder.getFromLocation(point.lat, point.lng, 1)?.firstOrNull())
        }
    }?.toDraft(point)

    /** Endereço escrito → ponto no mapa (para o CEP e o número). */
    suspend fun locate(query: String): GeoPoint? = geocode { geocoder, done ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            geocoder.getFromLocationName(query, 1, object : Geocoder.GeocodeListener {
                override fun onGeocode(addresses: MutableList<AndroidAddress>) = done(addresses.firstOrNull())
                override fun onError(errorMessage: String?) = done(null)
            })
        } else {
            @Suppress("DEPRECATION")
            done(geocoder.getFromLocationName(query, 1)?.firstOrNull())
        }
    }?.takeIf { it.hasLatitude() && it.hasLongitude() }?.let { GeoPoint(it.latitude, it.longitude) }

    private suspend fun geocode(call: (Geocoder, (AndroidAddress?) -> Unit) -> Unit): AndroidAddress? {
        if (!Geocoder.isPresent()) return null
        return withContext(Dispatchers.IO) {
            withTimeoutOrNull(10_000) {
                suspendCancellableCoroutine { cont ->
                    try {
                        call(Geocoder(context, Locale.forLanguageTag("pt-BR"))) { result -> if (cont.isActive) cont.resume(result) }
                    } catch (e: Exception) {
                        // Sem internet ou serviço do aparelho fora: a pessoa digita.
                        if (cont.isActive) cont.resume(null)
                    }
                }
            }
        }
    }

    private fun AndroidAddress.toDraft(point: GeoPoint) = AddressDraft(
        street = thoroughfare.orEmpty(),
        number = subThoroughfare?.takeIf { n -> n.any(Char::isDigit) }.orEmpty(),
        district = subLocality.orEmpty(),
        city = locality ?: subAdminArea.orEmpty(),
        state = adminArea?.let(::stateCode).orEmpty(),
        cep = postalCode?.filter(Char::isDigit)?.take(8).orEmpty(),
        lat = point.lat,
        lng = point.lng,
    )

    companion object {
        private val States = mapOf(
            "acre" to "AC", "alagoas" to "AL", "amapá" to "AP", "amazonas" to "AM", "bahia" to "BA", "ceará" to "CE",
            "distrito federal" to "DF", "espírito santo" to "ES", "goiás" to "GO", "maranhão" to "MA", "mato grosso" to "MT",
            "mato grosso do sul" to "MS", "minas gerais" to "MG", "pará" to "PA", "paraíba" to "PB", "paraná" to "PR",
            "pernambuco" to "PE", "piauí" to "PI", "rio de janeiro" to "RJ", "rio grande do norte" to "RN",
            "rio grande do sul" to "RS", "rondônia" to "RO", "roraima" to "RR", "santa catarina" to "SC",
            "são paulo" to "SP", "sergipe" to "SE", "tocantins" to "TO",
        )

        /** "São Paulo" ou "State of São Paulo" → "SP"; já sigla fica como está. */
        fun stateCode(name: String): String {
            val clean = name.trim().lowercase(Locale.ROOT).removePrefix("state of ").removePrefix("estado de ").removePrefix("estado do ")
            if (clean.length == 2) return clean.uppercase(Locale.ROOT)
            return States[clean] ?: name.trim().take(2).uppercase(Locale.ROOT)
        }
    }
}
