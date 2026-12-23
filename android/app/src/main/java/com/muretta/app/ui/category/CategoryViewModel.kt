package com.muretta.app.ui.category

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.navigation.toRoute
import androidx.paging.PagingData
import androidx.paging.cachedIn
import com.muretta.app.core.data.CatalogRepository
import com.muretta.app.core.model.Product
import com.muretta.app.ui.navigation.CategoryRoute
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import javax.inject.Inject

@HiltViewModel
class CategoryViewModel @Inject constructor(
    private val savedStateHandle: SavedStateHandle,
    catalog: CatalogRepository,
) : ViewModel() {
    val route = savedStateHandle.toRoute<CategoryRoute>()

    /** Busca dentro da categoria, feita no servidor (espera a pessoa parar de digitar). */
    val query: StateFlow<String> = savedStateHandle.getStateFlow(KEY_QUERY, "")

    /** Produtos da categoria na loja da Início (a mais perto aberta). null = nenhuma loja carregada. */
    val products: Flow<PagingData<Product>>? = route.storeId?.let { storeId ->
        query.map { it.trim() }.distinctUntilChanged()
            .debounce { if (it.isEmpty()) 0L else 300L }
            .flatMapLatest { q -> catalog.storeProducts(storeId, categoryId = route.categoryId, query = q) }
            .cachedIn(viewModelScope)
    }

    fun setQuery(value: String) { savedStateHandle[KEY_QUERY] = value.take(60) }

    private companion object {
        const val KEY_QUERY = "busca"
    }
}
