package com.muretta.app.ui.store

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import androidx.paging.PagingData
import androidx.paging.cachedIn
import com.muretta.app.core.data.AddressRepository
import com.muretta.app.core.data.CatalogRepository
import com.muretta.app.core.data.appErrorOrNull
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.network.AppError
import com.muretta.app.ui.navigation.StoreRoute
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/** O que a tela sabe sobre a loja: ainda carregando, achou, ou não deu para buscar. */
sealed interface StoreHeaderState {
    data object Loading : StoreHeaderState
    data class Ready(val store: Store) : StoreHeaderState
    data class Failed(val error: AppError) : StoreHeaderState
}

@HiltViewModel
class StoreViewModel @Inject constructor(
    private val savedStateHandle: SavedStateHandle,
    private val catalog: CatalogRepository,
    private val addresses: AddressRepository,
) : ViewModel() {
    private val storeId = savedStateHandle.toRoute<StoreRoute>().storeId

    private val fetchError = MutableStateFlow<AppError?>(null)
    val headerError: StateFlow<AppError?> = fetchError.asStateFlow()

    /** Loja do cache (abre na hora); se não estiver salva, busca no servidor. */
    val store: StateFlow<Store?> = catalog.observeStore(storeId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    /** Busca e categoria dentro da loja (sobrevivem ao Android fechar o app no meio). */
    val query: StateFlow<String> = savedStateHandle.getStateFlow(KEY_QUERY, "")
    val categoryId: StateFlow<String?> = savedStateHandle.getStateFlow(KEY_CATEGORY, null)

    /** Categorias que já apareceram na vitrine baixada, para os filtros. */
    val categories: StateFlow<List<Category>> = catalog.observeStoreCategories(storeId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    /** Vitrine paginada; busca e filtro são feitos no servidor (espera a pessoa parar de digitar). */
    val products: Flow<PagingData<Product>> = combine(
        query.map { it.trim() }.distinctUntilChanged().debounce { if (it.isEmpty()) 0L else 300L },
        categoryId,
    ) { q, category -> q to category }
        .distinctUntilChanged()
        .flatMapLatest { (q, category) -> catalog.storeProducts(storeId, category, q) }
        .cachedIn(viewModelScope)

    fun setQuery(value: String) { savedStateHandle[KEY_QUERY] = value.take(60) }

    /** Tocar de novo na categoria escolhida volta para "Tudo". */
    fun toggleCategory(id: String?) { savedStateHandle[KEY_CATEGORY] = id.takeIf { it != categoryId.value } }

    init {
        viewModelScope.launch {
            if (catalog.observeStore(storeId).first() == null) loadStore()
        }
    }

    fun loadStore() {
        viewModelScope.launch {
            fetchError.value = null
            fetchError.value = catalog.fetchStore(storeId, addresses.currentPoint()).appErrorOrNull()
        }
    }

    private companion object {
        const val KEY_QUERY = "busca"
        const val KEY_CATEGORY = "categoria"
    }
}
