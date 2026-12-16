package com.zereboco.app.ui.store

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import androidx.paging.PagingData
import androidx.paging.cachedIn
import com.zereboco.app.core.data.AddressRepository
import com.zereboco.app.core.data.CatalogRepository
import com.zereboco.app.core.data.appErrorOrNull
import com.zereboco.app.core.model.Product
import com.zereboco.app.core.model.Store
import com.zereboco.app.core.network.AppError
import com.zereboco.app.ui.navigation.StoreRoute
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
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
    savedStateHandle: SavedStateHandle,
    private val catalog: CatalogRepository,
    private val addresses: AddressRepository,
) : ViewModel() {
    private val storeId = savedStateHandle.toRoute<StoreRoute>().storeId

    private val fetchError = MutableStateFlow<AppError?>(null)
    val headerError: StateFlow<AppError?> = fetchError.asStateFlow()

    /** Loja do cache (abre na hora); se não estiver salva, busca no servidor. */
    val store: StateFlow<Store?> = catalog.observeStore(storeId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val products: Flow<PagingData<Product>> = catalog.storeProducts(storeId).cachedIn(viewModelScope)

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
}
