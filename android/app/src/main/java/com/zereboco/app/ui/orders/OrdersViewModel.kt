package com.zereboco.app.ui.orders

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.AccountRepository
import com.zereboco.app.core.data.OrderRepository
import com.zereboco.app.core.model.OrderSummary
import com.zereboco.app.core.network.AppError
import com.zereboco.app.core.network.toAppError
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class OrdersViewModel @Inject constructor(
    private val orders: OrderRepository,
    account: AccountRepository,
) : ViewModel() {
    val signedIn: StateFlow<Boolean> = account.session.map { it != null }
        .stateIn(viewModelScope, SharingStarted.Eagerly, account.session.value != null)

    /** null = lendo o aparelho. Mostra o que está guardado na hora e atualiza por cima. */
    val list: StateFlow<List<OrderSummary>?> = orders.orders
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    private val _refreshing = MutableStateFlow(false)
    val refreshing: StateFlow<Boolean> = _refreshing.asStateFlow()

    private val _error = MutableStateFlow<AppError?>(null)
    val error: StateFlow<AppError?> = _error.asStateFlow()

    init {
        // Ao entrar (ou ao abrir com conta), busca a lista.
        viewModelScope.launch { signedIn.distinctUntilChanged().filter { it }.collect { refresh() } }
    }

    fun refresh() {
        if (_refreshing.value || !signedIn.value) return
        viewModelScope.launch {
            _refreshing.value = true
            _error.value = orders.refreshOrders().exceptionOrNull()?.toAppError()
            _refreshing.value = false
        }
    }
}
