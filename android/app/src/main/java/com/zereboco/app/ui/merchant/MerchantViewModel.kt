package com.zereboco.app.ui.merchant

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.suspendRunCatching
import com.zereboco.app.core.model.OrderStatus
import com.zereboco.app.core.network.AppError
import com.zereboco.app.core.network.MerchantOrderDto
import com.zereboco.app.core.network.StatusRequest
import com.zereboco.app.core.network.StoreOpenRequest
import com.zereboco.app.core.network.ZeRebocoApi
import com.zereboco.app.core.network.toAppError
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Próximo passo que a loja pode dar em cada status (o servidor confere de novo). */
fun OrderStatus.nextForStore(): Pair<OrderStatus, String>? = when (this) {
    OrderStatus.Placed -> OrderStatus.Accepted to "Aceitar"
    OrderStatus.Accepted -> OrderStatus.Preparing to "Começar a separar"
    OrderStatus.Preparing -> OrderStatus.OutForDelivery to "Saiu para entrega"
    OrderStatus.OutForDelivery -> OrderStatus.Delivered to "Entregue"
    else -> null
}

/** Como a loja interrompe o pedido: recusa antes de aceitar, cancela enquanto separa. */
fun OrderStatus.stopForStore(): Pair<OrderStatus, String>? = when (this) {
    OrderStatus.Placed -> OrderStatus.Rejected to "Recusar"
    OrderStatus.Accepted, OrderStatus.Preparing -> OrderStatus.Canceled to "Cancelar"
    else -> null
}

/**
 * Minha loja: pedidos da loja e o próximo passo de cada um. Com a tela aberta, atualiza a cada
 * 30 s (pedido novo aparece sem puxar); fechada, não gasta nada.
 */
@HiltViewModel
class MerchantViewModel @Inject constructor(private val api: ZeRebocoApi) : ViewModel() {
    private val _orders = MutableStateFlow<List<MerchantOrderDto>?>(null)
    val orders: StateFlow<List<MerchantOrderDto>?> = _orders.asStateFlow()

    private val _error = MutableStateFlow<AppError?>(null)
    val error: StateFlow<AppError?> = _error.asStateFlow()

    private val _working = MutableStateFlow<String?>(null)
    /** Id do pedido que está mudando de status (o botão dele mostra "carregando"). */
    val working: StateFlow<String?> = _working.asStateFlow()

    private val _message = MutableStateFlow<String?>(null)
    val message: StateFlow<String?> = _message.asStateFlow()

    /** Só existe enquanto alguém observa (a tela aberta). */
    val ticker: StateFlow<Unit> = flow {
        while (true) {
            refresh()
            emit(Unit)
            delay(30_000)
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), Unit)

    suspend fun refresh() {
        suspendRunCatching { api.merchantOrders().orders }
            .onSuccess { _orders.value = it; _error.value = null }
            .onFailure { _error.value = it.toAppError() }
    }

    fun reload() {
        viewModelScope.launch { refresh() }
    }

    fun advance(order: MerchantOrderDto, to: OrderStatus) {
        if (_working.value != null) return
        _working.value = order.id
        _message.value = null
        viewModelScope.launch {
            // Escrita: não repete sozinho. Se falhar, a lista atualiza e mostra o status real.
            suspendRunCatching { api.merchantSetStatus(order.id, StatusRequest(to.id)) }
                .onFailure { _message.value = it.toAppError().message }
            refresh()
            _working.value = null
        }
    }

    fun setOpen(open: Boolean) {
        viewModelScope.launch {
            suspendRunCatching { api.merchantSetOpen(StoreOpenRequest(open)) }
                .onSuccess { _message.value = if (open) "Loja aberta: os clientes já podem pedir." else "Loja fechada: ninguém consegue pedir até abrir de novo." }
                .onFailure { _message.value = it.toAppError().message }
        }
    }
}
