package com.zereboco.app.ui.checkout

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.AccountRepository
import com.zereboco.app.core.data.AddressRepository
import com.zereboco.app.core.data.CartRepository
import com.zereboco.app.core.data.OrderRepository
import com.zereboco.app.core.data.PlaceResult
import com.zereboco.app.core.model.Address
import com.zereboco.app.core.model.Cart
import com.zereboco.app.core.model.PaymentMethod
import com.zereboco.app.core.model.Quote
import com.zereboco.app.core.model.SubstitutionPolicy
import com.zereboco.app.core.network.AppError
import com.zereboco.app.core.network.toAppError
import com.zereboco.app.core.util.Masks
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Estado da cotação do servidor (é ela que vale para o total e o prazo). */
sealed interface QuoteState {
    data object Loading : QuoteState
    data class Ready(val quote: Quote) : QuoteState
    data class Failed(val error: AppError) : QuoteState
}

/** Enviando o pedido / conferindo se chegou / não deu para saber. */
enum class SendState { Idle, Sending, Checking, Unknown }

@HiltViewModel
class CheckoutViewModel @Inject constructor(
    private val saved: SavedStateHandle,
    private val carts: CartRepository,
    private val addresses: AddressRepository,
    private val orders: OrderRepository,
    account: AccountRepository,
) : ViewModel() {
    val cart: StateFlow<Cart> = carts.cart.stateIn(viewModelScope, SharingStarted.Eagerly, Cart.Empty)
    val address: StateFlow<Address?> = addresses.selected
    val signedIn: StateFlow<Boolean> = account.session.map { it != null }
        .stateIn(viewModelScope, SharingStarted.Eagerly, account.session.value != null)

    val payment: StateFlow<PaymentMethod> = saved.getStateFlow(KEY_PAYMENT, PaymentMethod.Pix)
    val substitution: StateFlow<SubstitutionPolicy> = saved.getStateFlow(KEY_SUBST, SubstitutionPolicy.Call)
    val changeFor: StateFlow<String> = saved.getStateFlow(KEY_CHANGE, "")
    val notes: StateFlow<String> = saved.getStateFlow(KEY_NOTES, "")

    private val _quote = MutableStateFlow<QuoteState>(QuoteState.Loading)
    val quote: StateFlow<QuoteState> = _quote.asStateFlow()

    private val _send = MutableStateFlow(SendState.Idle)
    val send: StateFlow<SendState> = _send.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    private val _placed = MutableSharedFlow<String>(extraBufferCapacity = 1)
    /** Pedido criado: id para abrir o acompanhamento. */
    val placed: SharedFlow<String> = _placed.asSharedFlow()

    private var quoteJob: Job? = null
    private var startedAt = 0L

    init {
        // Recota quando o carrinho, o endereço ou a sessão mudam (nunca a cada tecla).
        viewModelScope.launch {
            combine(cart, address, signedIn) { c, a, s -> Triple(c, a, s) }
                .distinctUntilChanged()
                .collect { (c, a, s) -> if (s && a != null && !c.isEmpty) requote(c, a) }
        }
    }

    fun setPayment(value: PaymentMethod) { saved[KEY_PAYMENT] = value }
    fun setSubstitution(value: SubstitutionPolicy) { saved[KEY_SUBST] = value }
    fun setChangeFor(value: String) { saved[KEY_CHANGE] = value }
    fun setNotes(value: String) { saved[KEY_NOTES] = value.take(300) }

    fun retryQuote() {
        val a = address.value ?: return
        requote(cart.value, a)
    }

    private fun requote(c: Cart, a: Address) {
        quoteJob?.cancel()
        quoteJob = viewModelScope.launch {
            _quote.value = QuoteState.Loading
            _quote.value = orders.quote(c, a).fold(
                onSuccess = { QuoteState.Ready(it) },
                onFailure = { QuoteState.Failed(it.toAppError()) },
            )
        }
    }

    /** Troco precisa ser maior que o total (senão o entregador não tem como dar troco). */
    fun changeProblem(total: Int): String? {
        if (payment.value != PaymentMethod.Cash) return null
        val cents = Masks.centsFromMoney(changeFor.value) ?: return null
        return if (cents < total) "O troco precisa ser para um valor maior que o total." else null
    }

    fun place() {
        if (_send.value == SendState.Sending || _send.value == SendState.Checking) return
        val q = (quote.value as? QuoteState.Ready)?.quote ?: return
        val a = address.value ?: return
        if (!q.canOrder) return
        changeProblem(q.totalCents)?.let { _error.value = it; return }
        _error.value = null
        _send.value = SendState.Sending
        startedAt = System.currentTimeMillis()
        viewModelScope.launch {
            val result = orders.place(
                cart = cart.value,
                address = a,
                payment = payment.value,
                substitution = substitution.value,
                changeForCents = Masks.centsFromMoney(changeFor.value),
                notes = notes.value,
                expectedTotalCents = q.totalCents,
            )
            handle(result)
        }
    }

    /** "Não deu para saber": confere de novo na lista de pedidos antes de deixar pedir outra vez. */
    fun checkAgain() {
        val store = cart.value.store ?: return
        val q = (quote.value as? QuoteState.Ready)?.quote ?: return
        _send.value = SendState.Checking
        viewModelScope.launch { handle(orders.findJustPlaced(store.id, q.totalCents, startedAt)) }
    }

    private suspend fun handle(result: PlaceResult) {
        when (result) {
            is PlaceResult.Placed -> {
                carts.clear()
                _send.value = SendState.Idle
                _placed.tryEmit(result.orderId)
            }
            is PlaceResult.Refused -> {
                _send.value = SendState.Idle
                _error.value = if (result.error == AppError.Offline) {
                    "O pedido não chegou na loja. Confira a internet e tente de novo."
                } else {
                    result.error.message
                }
                if (!result.error.isConnectivity) retryQuote() // estoque ou loja mudaram: mostra a cotação nova
            }
            PlaceResult.Unknown -> {
                _send.value = SendState.Unknown
                _error.value = "A conexão caiu durante o envio e não deu para saber se o pedido chegou. Confira antes de pedir de novo."
            }
        }
    }

    private companion object {
        const val KEY_PAYMENT = "pagamento"
        const val KEY_SUBST = "substituicao"
        const val KEY_CHANGE = "troco"
        const val KEY_NOTES = "obs"
    }
}
