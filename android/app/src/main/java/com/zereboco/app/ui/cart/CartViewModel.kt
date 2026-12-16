package com.zereboco.app.ui.cart

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.CartRepository
import com.zereboco.app.core.model.Cart
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class CartViewModel @Inject constructor(private val repository: CartRepository) : ViewModel() {
    /** null até ler o banco (evita piscar "carrinho vazio" ao abrir a aba). */
    val cart: StateFlow<Cart?> = repository.cart
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    fun setQuantity(productId: String, quantity: Int) {
        viewModelScope.launch { repository.setQuantity(productId, quantity) }
    }

    fun clear() {
        viewModelScope.launch { repository.clear() }
    }
}
