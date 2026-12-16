package com.zereboco.app.ui.category

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import androidx.paging.PagingData
import androidx.paging.cachedIn
import com.zereboco.app.core.data.CatalogRepository
import com.zereboco.app.core.model.Product
import com.zereboco.app.ui.navigation.CategoryRoute
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.Flow
import javax.inject.Inject

@HiltViewModel
class CategoryViewModel @Inject constructor(
    savedStateHandle: SavedStateHandle,
    catalog: CatalogRepository,
) : ViewModel() {
    val route = savedStateHandle.toRoute<CategoryRoute>()

    /** Produtos da categoria na loja da Início (a mais perto aberta). null = nenhuma loja carregada. */
    val products: Flow<PagingData<Product>>? = route.storeId?.let {
        catalog.storeProducts(it, categoryId = route.categoryId).cachedIn(viewModelScope)
    }
}
