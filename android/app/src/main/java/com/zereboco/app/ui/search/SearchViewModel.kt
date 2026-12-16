package com.zereboco.app.ui.search

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.paging.PagingData
import androidx.paging.cachedIn
import com.zereboco.app.core.data.AddressRepository
import com.zereboco.app.core.data.CatalogRepository
import com.zereboco.app.core.data.SettingsRepository
import com.zereboco.app.core.model.Category
import com.zereboco.app.core.model.Product
import com.zereboco.app.core.model.Store
import com.zereboco.app.ui.home.HomeShelves
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.mapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Busca na loja da Início: no servidor (sem acento, por prefixo e com sinônimos do balcão:
 * "teflon" acha veda-rosca), paginada e guardada por 5 min. Sem resposta do servidor, busca no
 * que já foi baixado no aparelho.
 */
@HiltViewModel
class SearchViewModel @Inject constructor(
    private val savedState: SavedStateHandle,
    private val catalog: CatalogRepository,
    private val settings: SettingsRepository,
    addresses: AddressRepository,
) : ViewModel() {

    val query: StateFlow<String> = savedState.getStateFlow(KEY, "")

    /** Termo depois que a pessoa parou de digitar (não busca a cada letra: economiza dados). */
    private val term: Flow<String> = query
        .map { it.trim() }
        .debounce { if (it.isEmpty()) 0L else 350L }
        .distinctUntilChanged()

    private val homeStoreId: StateFlow<String?> = addresses.point.flatMapLatest { catalog.observeHomeStoreId(it) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, null)

    val homeStore: StateFlow<Store?> = homeStoreId
        .flatMapLatest { id -> if (id == null) flowOf(null) else catalog.observeStore(id) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    /** Termo que está valendo nos resultados (para o texto "Nada encontrado para ..."). */
    val activeTerm: StateFlow<String> = term.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), "")

    val results: Flow<PagingData<Product>> = combine(term, homeStoreId) { t, id -> t to id }
        .distinctUntilChanged()
        .flatMapLatest { (t, id) ->
            if (t.length < MIN_CHARS || id == null) flowOf(PagingData.empty()) else catalog.storeProducts(id, query = t)
        }
        .cachedIn(viewModelScope)

    /** Reserva sem internet: o que bate com o termo entre os produtos já baixados. */
    val offlineResults: StateFlow<List<Product>> = combine(term, homeStoreId) { t, id -> t to id }
        .mapLatest { (t, id) -> if (t.length < MIN_CHARS || id == null) emptyList() else catalog.searchCached(id, t) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val recent: StateFlow<List<String>> = settings.recentSearches
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val categories: StateFlow<List<Category>> = catalog.observeCategories()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CatalogRepository.DefaultCategories)

    /** "Em alta": um produto por categoria da loja da Início. */
    val trending: StateFlow<List<Product>> = homeStoreId
        .flatMapLatest { id -> if (id == null) flowOf(emptyList()) else catalog.observeStoreShelf(id) }
        .map { HomeShelves.from(it).featured }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val hasStore: StateFlow<Boolean> = homeStoreId.map { it != null }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), true)

    fun onQueryChange(value: String) {
        savedState[KEY] = value.take(80)
    }

    /** Buscou de verdade (Enter, sugestão ou abriu um resultado): guarda nas recentes. */
    fun remember(term: String = query.value) {
        viewModelScope.launch { settings.addRecentSearch(term) }
    }

    fun clearRecent() {
        viewModelScope.launch { settings.clearRecentSearches() }
    }

    companion object {
        const val MIN_CHARS = 2
        private const val KEY = "busca"

        /** Buscas populares (as mesmas dos apps iOS e RN). */
        val Popular = listOf("lâmpada", "tanque", "veda rosca", "pulverizador", "puxador", "fita de led")
    }
}
