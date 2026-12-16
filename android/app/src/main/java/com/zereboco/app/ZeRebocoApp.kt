package com.zereboco.app

import android.app.Application
import android.os.StrictMode
import coil3.ImageLoader
import coil3.PlatformContext
import coil3.SingletonImageLoader
import coil3.disk.DiskCache
import coil3.memory.MemoryCache
import coil3.network.okhttp.OkHttpNetworkFetcherFactory
import coil3.request.allowRgb565
import coil3.request.crossfade
import com.zereboco.app.core.data.CacheJanitor
import com.zereboco.app.core.data.SettingsRepository
import com.zereboco.app.core.device.DeviceProfile
import com.zereboco.app.core.di.AppScope
import com.zereboco.app.core.network.ServerConfig
import dagger.Lazy
import dagger.hilt.android.HiltAndroidApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okio.Path.Companion.toOkioPath
import javax.inject.Inject

@HiltAndroidApp
class ZeRebocoApp : Application(), SingletonImageLoader.Factory {

    @Inject lateinit var okHttp: Lazy<OkHttpClient>
    @Inject lateinit var device: DeviceProfile
    @Inject lateinit var settings: SettingsRepository
    @Inject lateinit var server: ServerConfig
    @Inject lateinit var janitor: CacheJanitor
    @Inject @AppScope lateinit var appScope: CoroutineScope

    override fun onCreate() {
        if (BuildConfig.DEBUG) enableStrictMode()
        super.onCreate()
        // Servidor escolhido em Conta > Servidor (troca na hora, sem reiniciar).
        appScope.launch { settings.server.collect(server::use) }
        appScope.launch(Dispatchers.IO) { runCatching { janitor.prune() } }
    }

    /**
     * Fotos: um carregador só, com o mesmo cliente HTTP da API.
     * - memória: 10 a 15% da memória do app (menos nos aparelhos de entrada);
     * - disco: 80 MB, para a vitrine abrir sem baixar as fotos de novo (economiza dados);
     * - aparelho de entrada: RGB_565 (metade da memória por foto) e sem animação de troca.
     * As fotos são sempre decodificadas no tamanho em que aparecem (nunca a foto inteira).
     */
    override fun newImageLoader(context: PlatformContext): ImageLoader =
        ImageLoader.Builder(context)
            .components { add(OkHttpNetworkFetcherFactory(callFactory = { okHttp.get() })) }
            .memoryCache {
                MemoryCache.Builder()
                    .maxSizePercent(context, device.imageMemoryPercent)
                    .build()
            }
            .diskCache {
                DiskCache.Builder()
                    .directory(context.cacheDir.resolve("fotos").toOkioPath())
                    .maxSizeBytes(80L * 1024 * 1024)
                    .build()
            }
            .allowRgb565(device.isLowEnd)
            .crossfade(!device.isLowEnd)
            .build()

    private fun enableStrictMode() {
        StrictMode.setThreadPolicy(
            StrictMode.ThreadPolicy.Builder().detectDiskReads().detectDiskWrites().detectNetwork().penaltyLog().build(),
        )
        StrictMode.setVmPolicy(
            StrictMode.VmPolicy.Builder().detectLeakedClosableObjects().detectLeakedSqlLiteObjects().penaltyLog().build(),
        )
    }
}
