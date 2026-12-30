package com.muretta.app.ui.orders

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import com.muretta.app.core.data.OrderRepository
import com.muretta.app.core.model.IssueKind
import com.muretta.app.core.model.OrderDetail
import com.muretta.app.core.network.AppError
import com.muretta.app.core.network.toAppError
import com.muretta.app.ui.navigation.OrderRoute
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.onStart
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Acompanhamento do pedido. Enquanto a tela está aberta e o pedido em andamento, escuta o
 * WebSocket (ou consulta a cada 15 s); ao terminar (entregue, cancelado), para de escutar.
 */
@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class OrderDetailViewModel @Inject constructor(
    saved: SavedStateHandle,
    private val orders: OrderRepository,
) : ViewModel() {
    private val route = saved.toRoute<OrderRoute>()
    private val id = route.orderId

    /** Aberto pela Minha loja: a loja vê o pedido, mas não avalia nem cancela como cliente. */
    val asStore: Boolean = route.asStore

    private val _error = MutableStateFlow<AppError?>(null)
    val error: StateFlow<AppError?> = _error.asStateFlow()

    private val _busy = MutableStateFlow(false)
    val busy: StateFlow<Boolean> = _busy.asStateFlow()

    private val _message = MutableStateFlow<String?>(null)
    /** Erro de uma ação (cancelar, avaliar). */
    val message: StateFlow<String?> = _message.asStateFlow()

    private val stored = orders.observeOrder(id)

    /** Avisos ao vivo só com o pedido em andamento; cada aviso busca o detalhe de novo. */
    private val live = stored
        .map { it?.status?.isFinished ?: false }
        .distinctUntilChanged()
        .flatMapLatest { finished ->
            if (finished) flowOf(Unit) else orders.liveUpdates(id).onEach { refresh() }.onStart { emit(Unit) }
        }

    /** Só escuta enquanto a tela está visível (WhileSubscribed): sem bateria gasta em segundo plano. */
    val order: StateFlow<OrderDetail?> = combine(stored, live) { o, _ -> o }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch { _error.value = orders.refreshOrder(id).exceptionOrNull()?.toAppError() }
    }

    fun cancel() = act { orders.cancel(id) }

    fun review(rating: Int) = act { orders.review(id, rating) }

    /** Envia o problema; [onSent] só roda se a loja recebeu (o texto digitado não se perde numa falha). */
    fun report(kind: IssueKind, productId: String?, description: String, onSent: () -> Unit) =
        act { orders.reportIssue(id, kind, productId, description).onSuccess { onSent() } }

    fun clearMessage() { _message.value = null }

    private fun act(block: suspend () -> Result<Unit>) {
        if (_busy.value) return
        _busy.value = true
        _message.value = null
        viewModelScope.launch {
            block().onFailure { _message.value = it.toAppError().message }
            _busy.value = false
        }
    }
}
