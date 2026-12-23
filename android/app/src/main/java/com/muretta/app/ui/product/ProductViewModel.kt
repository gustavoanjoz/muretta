package com.muretta.app.ui.product

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import com.muretta.app.core.data.AddToCartResult
import com.muretta.app.core.data.AddressRepository
import com.muretta.app.core.data.CartRepository
import com.muretta.app.core.data.CatalogRepository
import com.muretta.app.core.model.Cart
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.ui.navigation.ProductRoute
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.distinctUntilChangedBy
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Aviso da tela do produto depois de adicionar. */
sealed interface ProductEvent {
    data class Added(val quantity: Int) : ProductEvent
    data class AskReplaceCart(val currentStoreName: String, val quantity: Int) : ProductEvent
}

@HiltViewModel
class ProductViewModel @Inject constructor(
    savedStateHandle: SavedStateHandle,
    private val catalog: CatalogRepository,
    private val cartRepository: CartRepository,
    private val addresses: AddressRepository,
) : ViewModel() {
    private val route = savedStateHandle.toRoute<ProductRoute>()

    /** false só enquanto o banco responde (evita piscar "produto não encontrado" ao abrir). */
    val loaded: StateFlow<Boolean> = catalog.observeProduct(route.productId).map { true }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), false)

    /** "Combina com": mesma categoria e loja, entre os produtos já baixados. */
    val related: StateFlow<List<Product>> = catalog.observeProduct(route.productId)
        .distinctUntilChangedBy { it?.categoryId }
        .flatMapLatest { p -> if (p == null) flowOf(emptyList()) else catalog.observeRelated(p) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val product: StateFlow<Product?> = catalog.observeProduct(route.productId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val store: StateFlow<Store?> = catalog.observeStore(route.storeId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val inCart: StateFlow<Int> = cartRepository.cart.map { it.quantityOf(route.productId) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)

    val categories: StateFlow<List<Category>> = catalog.observeCategories()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CatalogRepository.DefaultCategories)

    private val _events = MutableSharedFlow<ProductEvent>(extraBufferCapacity = 1)
    val events: SharedFlow<ProductEvent> = _events.asSharedFlow()

    init {
        viewModelScope.launch {
            if (catalog.observeStore(route.storeId).first() == null) catalog.fetchStore(route.storeId, addresses.currentPoint())
        }
    }

    fun add(quantity: Int, replace: Boolean = false) {
        val p = product.value ?: return
        val s = store.value ?: return
        viewModelScope.launch {
            val result = if (replace) cartRepository.replaceWith(p, s, quantity) else cartRepository.add(p, s, quantity)
            _events.emit(
                when (result) {
                    is AddToCartResult.Added -> ProductEvent.Added(quantity)
                    is AddToCartResult.OtherStore -> ProductEvent.AskReplaceCart(result.currentStoreName, quantity)
                },
            )
        }
    }

    companion object {
        val MaxQuantity = Cart.MAX_QUANTITY
    }
}
