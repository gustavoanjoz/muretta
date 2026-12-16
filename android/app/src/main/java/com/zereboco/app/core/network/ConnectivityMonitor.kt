package com.zereboco.app.core.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import androidx.compose.runtime.Immutable
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.stateIn

/** Como está a internet agora. */
@Immutable
data class Connectivity(
    val isOnline: Boolean,
    /** Rede fraca (2G/3G ou banda estimada baixa): a tela avisa e carrega só o essencial. */
    val isSlow: Boolean = false,
    /** Dados móveis ou rede limitada: evitar baixar o que não aparece na tela. */
    val isMetered: Boolean = false,
    /** "Economia de dados" do Android ligada para o app. */
    val dataSaver: Boolean = false,
) {
    /** Economizar dados (fotos menores, sem pré-carregar). */
    val saveData: Boolean get() = isSlow || dataSaver

    companion object {
        val Unknown = Connectivity(isOnline = true)
    }
}

/**
 * Observa a rede do aparelho (sem consultar o servidor, sem gastar bateria).
 * "Sem internet" só quando o Android diz que não há rede validada; a falha de um pedido
 * continua sendo tratada pela tela (o servidor pode estar fora com a internet ok).
 */
class ConnectivityMonitor(context: Context, scope: CoroutineScope) {
    private val cm = context.getSystemService(ConnectivityManager::class.java)

    val state: StateFlow<Connectivity> = callbackFlow {
        fun publish() {
            trySend(current())
        }
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) = publish()
            override fun onLost(network: Network) = publish()
            override fun onUnavailable() = publish()
            override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) = publish()
        }
        publish()
        runCatching { cm.registerDefaultNetworkCallback(callback) }.onFailure { publish() }
        awaitClose { runCatching { cm.unregisterNetworkCallback(callback) } }
    }
        .conflate()
        // Troca de Wi-Fi para dados dispara perda e volta em sequência: espera estabilizar
        // para o aviso de "sem internet" não piscar.
        .debounce(600)
        .distinctUntilChanged()
        .stateIn(scope, SharingStarted.Eagerly, current())

    fun current(): Connectivity {
        val network = cm.activeNetwork ?: return Connectivity(isOnline = false)
        val caps = cm.getNetworkCapabilities(network) ?: return Connectivity(isOnline = false)
        val online = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
        val kbps = caps.linkDownstreamBandwidthKbps
        return Connectivity(
            isOnline = online,
            isSlow = online && kbps in 1 until SLOW_KBPS,
            isMetered = cm.isActiveNetworkMetered,
            dataSaver = cm.restrictBackgroundStatus == ConnectivityManager.RESTRICT_BACKGROUND_STATUS_ENABLED,
        )
    }

    private companion object {
        /** Abaixo de ~1,5 Mbps estimados: fotos e listas demoram; mostrar aviso de conexão lenta. */
        const val SLOW_KBPS = 1500
    }
}
