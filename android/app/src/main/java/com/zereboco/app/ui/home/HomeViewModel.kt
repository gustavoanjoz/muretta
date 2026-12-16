package com.zereboco.app.ui.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.paging.PagingData
import androidx.paging.cachedIn
import com.zereboco.app.core.data.CatalogRepository
import com.zereboco.app.core.data.appErrorOrNull
import com.zereboco.app.core.model.Category
import com.zereboco.app.core.model.GeoPoint
import com.zereboco.app.core.model.Store
import com.zereboco.app.core.network.AppError
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val catalog: CatalogRepository,
) : ViewModel() {

    /** Ponto de entrega. SUPOSIÇÃO até o lote de endereço: centro de SP (igual aos apps iOS e RN). */
    val point: GeoPoint = GeoPoint.Default

    val categories: StateFlow<List<Category>> = catalog.observeCategories()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CatalogRepository.DefaultCategories)

    /** Lojas perto do ponto, paginadas e guardadas no aparelho (abre na hora, mesmo offline). */
    val stores: Flow<PagingData<Store>> = catalog.nearbyStores(point).cachedIn(viewModelScope)

    val homeStoreId: StateFlow<String?> = catalog.observeHomeStoreId(point)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    private val _categoriesError = MutableStateFlow<AppError?>(null)
    val categoriesError: StateFlow<AppError?> = _categoriesError.asStateFlow()

    init {
        refreshCategories()
    }

    fun refreshCategories() {
        viewModelScope.launch {
            _categoriesError.value = catalog.refreshCategories().appErrorOrNull()
        }
    }
}
