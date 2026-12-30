package com.muretta.app.ui.cart

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.muretta.app.core.data.CartRepository
import com.muretta.app.core.data.CatalogRepository
import com.muretta.app.core.model.Cart
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class CartViewModel @Inject constructor(
    private val repository: CartRepository,
    catalog: CatalogRepository,
) : ViewModel() {
    /** null até ler o banco (evita piscar "carrinho vazio" ao abrir a aba). */
    val cart: StateFlow<Cart?> = repository.cart
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    /** Foto da loja do carrinho, do catálogo salvo (null = logo desenhado). */
    val storeLogo: StateFlow<String?> = repository.cart
        .map { it.store?.id }
        .distinctUntilChanged()
        .flatMapLatest { id -> if (id == null) flowOf(null) else catalog.observeStore(id).map { it?.logoUrl } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    fun setQuantity(productId: String, quantity: Int) {
        viewModelScope.launch { repository.setQuantity(productId, quantity) }
    }

    fun clear() {
        viewModelScope.launch { repository.clear() }
    }
}
