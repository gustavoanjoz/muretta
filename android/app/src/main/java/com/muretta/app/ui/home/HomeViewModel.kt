package com.muretta.app.ui.home

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.paging.PagingData
import androidx.paging.cachedIn
import com.muretta.app.core.data.AccountRepository
import com.muretta.app.core.data.AddressRepository
import com.muretta.app.core.data.AvatarRepository
import com.muretta.app.core.data.CatalogRepository
import com.muretta.app.core.data.OrderRepository
import com.muretta.app.core.data.appErrorOrNull
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.Address
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.network.AppError
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.shareIn
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.io.File
import javax.inject.Inject

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val catalog: CatalogRepository,
    account: AccountRepository,
    addresses: AddressRepository,
    avatars: AvatarRepository,
    orders: OrderRepository,
) : ViewModel() {

    /** Endereço de entrega (topo da Início). null = ainda não informou: mostra "Informe seu endereço". */
    val address: StateFlow<Address?> = addresses.selected

    /** Iniciais no botão da conta quando a pessoa entrou. */
    val userInitials: StateFlow<String?> = account.session
        .map { session -> session?.let { it.user?.initials.orEmpty() } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    /** Foto de perfil guardada no aparelho (null = mostra as iniciais). */
    val userPhoto: StateFlow<File?> = avatars.photo

    /** Ponto de entrega: o endereço escolhido (sem endereço, centro de SP, como no iOS e no RN). */
    private val point = addresses.point

    val categories: StateFlow<List<Category>> = catalog.observeCategories()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CatalogRepository.DefaultCategories)

    /** Lojas perto do ponto, paginadas e guardadas no aparelho (abre na hora, mesmo offline). */
    val stores: Flow<PagingData<Store>> = point.flatMapLatest { catalog.nearbyStores(it) }.cachedIn(viewModelScope)

    val homeStoreId: StateFlow<String?> = point.flatMapLatest { catalog.observeHomeStoreId(it) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    /** Loja da Início (nome e cor para a linha "vendido por" das vitrines). */
    val homeStore: StateFlow<Store?> = homeStoreId
        .flatMapLatest { id -> if (id == null) flowOf(null) else catalog.observeStore(id) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    private val shelfProducts = homeStoreId
        .flatMapLatest { id -> if (id == null) flowOf(emptyList()) else catalog.observeStoreShelf(id) }
        .shareIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), replay = 1)

    /** "Peça de novo": produtos de pedidos entregues que ainda estão na vitrine (o mais novo primeiro). */
    val reorder: StateFlow<List<Product>> = combine(shelfProducts, orders.deliveredProductIds) { products, bought ->
        val byId = products.associateBy { it.id }
        bought.mapNotNull { byId[it] }.take(10)
    }
        .flowOn(Dispatchers.Default)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    /** Vitrines a partir da 1ª página da loja da Início (só 1 pedido ao servidor, não o catálogo todo). */
    val shelves: StateFlow<HomeShelves> = shelfProducts
        .map { products -> HomeShelves.from(products) }
        .flowOn(Dispatchers.Default)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), HomeShelves.Empty)

    private val _categoriesError = MutableStateFlow<AppError?>(null)
    val categoriesError: StateFlow<AppError?> = _categoriesError.asStateFlow()

    init {
        refreshCategories()
        viewModelScope.launch {
            homeStoreId.filterNotNull().distinctUntilChanged().collect { catalog.refreshStoreShelf(it) }
        }
    }

    fun refreshShelves() {
        val id = homeStoreId.value ?: return
        viewModelScope.launch { catalog.refreshStoreShelf(id, force = true) }
    }

    fun refreshCategories() {
        viewModelScope.launch {
            _categoriesError.value = catalog.refreshCategories().appErrorOrNull()
        }
    }
}

/** Vitrines da Início: um destaque por categoria e os mais baratos (até R$ 20). */
@Immutable
data class HomeShelves(val featured: List<Product>, val upTo20: List<Product>) {
    companion object {
        val Empty = HomeShelves(emptyList(), emptyList())

        fun from(products: List<Product>): HomeShelves {
            val available = products.filter { it.stockQty == null || it.stockQty > 0 }
            return HomeShelves(
                featured = available.distinctBy { it.categoryId }.take(12),
                upTo20 = available.filter { it.priceCents <= 2000 }.sortedBy { it.priceCents }.take(12),
            )
        }
    }
}
