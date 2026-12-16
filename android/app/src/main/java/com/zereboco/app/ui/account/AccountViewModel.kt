package com.zereboco.app.ui.account

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import coil3.SingletonImageLoader
import com.zereboco.app.core.data.Appearance
import com.zereboco.app.core.data.SettingsRepository
import com.zereboco.app.core.database.ZeRebocoDatabase
import com.zereboco.app.core.network.Server
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import java.io.File
import javax.inject.Inject

@HiltViewModel
class AccountViewModel @Inject constructor(
    @ApplicationContext private val context: Context,
    private val settings: SettingsRepository,
    private val db: ZeRebocoDatabase,
    private val okHttp: OkHttpClient,
) : ViewModel() {
    val appearance: StateFlow<Appearance> = settings.appearance
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), Appearance.System)

    val server: StateFlow<Server> = settings.server
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), Server.Default)

    /** Espaço usado pelo cache (catálogo + fotos + respostas), em bytes. null = calculando. */
    private val _cacheBytes = MutableStateFlow<Long?>(null)
    val cacheBytes: StateFlow<Long?> = _cacheBytes.asStateFlow()

    private val _clearing = MutableStateFlow(false)
    val clearing: StateFlow<Boolean> = _clearing.asStateFlow()

    init {
        measureCache()
    }

    fun setAppearance(value: Appearance) {
        viewModelScope.launch { settings.setAppearance(value) }
    }

    fun setServer(value: Server) {
        viewModelScope.launch {
            if (value != server.value) {
                settings.setServer(value)
                // Outro servidor = outro catálogo: o cache antigo não vale mais.
                clearCacheNow()
            }
        }
    }

    fun clearCache() {
        viewModelScope.launch { clearCacheNow() }
    }

    private suspend fun clearCacheNow() {
        _clearing.value = true
        withContext(Dispatchers.IO) {
            db.clearAllTables()
            SingletonImageLoader.get(context).let { loader ->
                loader.memoryCache?.clear()
                loader.diskCache?.clear()
            }
            runCatching { okHttp.cache?.evictAll() }
        }
        _clearing.value = false
        measureCache()
    }

    private fun measureCache() {
        viewModelScope.launch {
            _cacheBytes.value = withContext(Dispatchers.IO) {
                val dbFile = context.getDatabasePath("zereboco.db")
                listOf(context.cacheDir, dbFile.parentFile).sumOf { it?.sizeOnDisk() ?: 0L }
            }
        }
    }

    private fun File.sizeOnDisk(): Long = if (isFile) length() else listFiles()?.sumOf { it.sizeOnDisk() } ?: 0L
}
