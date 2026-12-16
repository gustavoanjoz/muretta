package com.zereboco.app.ui.category

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.AddressRepository
import com.zereboco.app.core.data.CatalogRepository
import com.zereboco.app.core.model.Category
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

@HiltViewModel
class AllCategoriesViewModel @Inject constructor(catalog: CatalogRepository, addresses: AddressRepository) : ViewModel() {
    val categories: StateFlow<List<Category>> = catalog.observeCategories()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CatalogRepository.DefaultCategories)

    /** Loja da Início (a mais perto aberta que entrega), lida do cache. */
    val homeStoreId: StateFlow<String?> = addresses.point.flatMapLatest { catalog.observeHomeStoreId(it) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
}
