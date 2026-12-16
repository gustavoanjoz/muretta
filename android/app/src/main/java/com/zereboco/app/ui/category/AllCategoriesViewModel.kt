package com.zereboco.app.ui.category

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.CatalogRepository
import com.zereboco.app.core.model.Category
import com.zereboco.app.core.model.GeoPoint
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

@HiltViewModel
class AllCategoriesViewModel @Inject constructor(catalog: CatalogRepository) : ViewModel() {
    val categories: StateFlow<List<Category>> = catalog.observeCategories()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CatalogRepository.DefaultCategories)

    /** Loja da Início (a mais perto aberta que entrega), lida do cache. */
    val homeStoreId: StateFlow<String?> = catalog.observeHomeStoreId(GeoPoint.Default)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
}
