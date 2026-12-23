package com.muretta.app.ui.search

import com.muretta.app.ui.catalog.shelfCardWidth
import com.muretta.app.designsystem.theme.isHugeText
import com.muretta.app.ui.catalog.productGridCells
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyGridItemSpanScope
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.SuggestionChipDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.paging.LoadState
import androidx.paging.compose.LazyPagingItems
import androidx.paging.compose.collectAsLazyPagingItems
import androidx.paging.compose.itemContentType
import androidx.paging.compose.itemKey
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.network.toAppError
import com.muretta.app.designsystem.component.ErrorMessage
import com.muretta.app.designsystem.component.PagingFooter
import com.muretta.app.designsystem.component.StaleDataNotice
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.component.categoryIcon
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.ui.catalog.ProductCard
import com.muretta.app.ui.catalog.ProductCardSkeleton
import com.muretta.app.ui.shell.LocalConnectivity

/**
 * Busca estilo Spotify: campo no topo; vazio, mostra recentes, buscas populares, "Em alta" e
 * categorias em cartões coloridos; digitando, resultados do servidor (com sinônimos). Sem
 * internet, mostra o que bate entre os produtos já baixados.
 */
@Composable
fun SearchScreen(
    contentPadding: PaddingValues,
    onOpenProduct: (productId: String, storeId: String) -> Unit,
    onOpenCategory: (id: String, name: String, storeId: String?) -> Unit,
    viewModel: SearchViewModel = hiltViewModel(),
) {
    val query by viewModel.query.collectAsStateWithLifecycle()
    val activeTerm by viewModel.activeTerm.collectAsStateWithLifecycle()
    val homeStore by viewModel.homeStore.collectAsStateWithLifecycle()
    val hasStore by viewModel.hasStore.collectAsStateWithLifecycle()
    val keyboard = LocalSoftwareKeyboardController.current
    val focus = LocalFocusManager.current

    val openProduct: (Product) -> Unit = { p ->
        viewModel.remember()
        keyboard?.hide()
        onOpenProduct(p.id, p.storeId)
    }
    val openCategory: (Category) -> Unit = { c -> onOpenCategory(c.id, c.name, homeStore?.id) }

    Column(Modifier.fillMaxSize().padding(bottom = contentPadding.calculateBottomPadding())) {
        SearchField(
            value = query,
            onValueChange = viewModel::onQueryChange,
            onSearch = {
                viewModel.remember()
                keyboard?.hide()
                focus.clearFocus()
            },
        )
        val trimmed = query.trim()
        when {
            trimmed.isEmpty() -> SearchHome(viewModel, homeStore, onPickTerm = { viewModel.onQueryChange(it); viewModel.remember(it) }, openProduct, openCategory)
            !hasStore -> StatusMessage(
                icon = MurettaIcons.Store,
                title = "Nenhuma loja aberta por perto",
                message = "A busca procura na loja mais perto que entrega no seu endereço. Tente de novo mais tarde.",
            )
            trimmed.length < SearchViewModel.MIN_CHARS -> StatusMessage(
                icon = MurettaIcons.Search,
                title = "Continue digitando",
                message = "Digite pelo menos 2 letras. Vale o nome do balcão: \"veda rosca\", \"fio 2,5\", \"bucha 6\".",
            )
            else -> Results(viewModel, activeTerm, homeStore, openProduct, onPickTerm = viewModel::onQueryChange)
        }
    }
}

@Composable
private fun SearchField(value: String, onValueChange: (String) -> Unit, onSearch: () -> Unit) {
    TextField(
        value = value,
        onValueChange = onValueChange,
        modifier = Modifier
            .statusBarsPadding()
            .padding(horizontal = Spacing.md, vertical = Spacing.sm)
            .fillMaxWidth()
            .heightIn(min = 56.dp),
        placeholder = { Text("O que falta na obra?") },
        leadingIcon = { MurettaIcon(MurettaIcons.Search, contentDescription = null) },
        trailingIcon = {
            if (value.isNotEmpty()) {
                IconButton(onClick = { onValueChange("") }) { MurettaIcon(MurettaIcons.Close, contentDescription = "Limpar busca") }
            }
        },
        singleLine = true,
        shape = CircleShape,
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.None, imeAction = ImeAction.Search, autoCorrectEnabled = false),
        keyboardActions = KeyboardActions(onSearch = { onSearch() }),
        colors = TextFieldDefaults.colors(
            focusedContainerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
            unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
            focusedIndicatorColor = Color.Transparent,
            unfocusedIndicatorColor = Color.Transparent,
            cursorColor = MaterialTheme.colorScheme.onSurface,
        ),
    )
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SearchHome(
    viewModel: SearchViewModel,
    store: Store?,
    onPickTerm: (String) -> Unit,
    onOpenProduct: (Product) -> Unit,
    onOpenCategory: (Category) -> Unit,
) {
    val recent by viewModel.recent.collectAsStateWithLifecycle()
    val trending by viewModel.trending.collectAsStateWithLifecycle()
    val categories by viewModel.categories.collectAsStateWithLifecycle()
    val full: LazyGridItemSpanScope.() -> GridItemSpan = { GridItemSpan(maxLineSpan) }

    LazyVerticalGrid(
        columns = GridCells.Fixed(if (isHugeText()) 1 else 2),
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = Spacing.md, end = Spacing.md, bottom = Spacing.xl),
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
        verticalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        if (recent.isNotEmpty()) {
            item(key = "recentes-titulo", span = full) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = Spacing.sm)) {
                    Text("Buscas recentes", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f).semantics { heading() })
                    MurettaTextButton("Limpar", onClick = viewModel::clearRecent)
                }
            }
            items(recent.take(5), key = { "r:$it" }, span = { GridItemSpan(maxLineSpan) }) { term ->
                Row(
                    Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp)
                        .clickable { onPickTerm(term) },
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.md),
                ) {
                    MurettaIcon(MurettaIcons.Clock, contentDescription = null, size = 20.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(term, style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }
        item(key = "populares", span = full) {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.padding(top = Spacing.sm)) {
                Text("Buscas populares", style = MaterialTheme.typography.titleLarge, modifier = Modifier.semantics { heading() })
                FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                    SearchViewModel.Popular.forEach { term ->
                        SuggestionChip(
                            onClick = { onPickTerm(term) },
                            label = { Text(term) },
                            colors = SuggestionChipDefaults.suggestionChipColors(labelColor = MaterialTheme.colorScheme.onSurface),
                        )
                    }
                }
            }
        }
        if (trending.isNotEmpty()) {
            item(key = "em-alta", span = full) {
                Column(verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
                    Text("Em alta", style = MaterialTheme.typography.titleLarge, modifier = Modifier.semantics { heading() })
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                        items(trending, key = { it.id }) { p ->
                            ProductCard(p, onClick = { onOpenProduct(p) }, storeName = store?.name, storeColor = store?.brandColor, modifier = Modifier.width(shelfCardWidth()))
                        }
                    }
                }
            }
        }
        item(key = "categorias-titulo", span = full) {
            Text("Navegar por categorias", style = MaterialTheme.typography.titleLarge, modifier = Modifier.semantics { heading() })
        }
        items(categories, key = { "c:${it.id}" }) { category -> BrowseCard(category, onClick = { onOpenCategory(category) }) }
    }
}

/** Cartão de categoria colorido (cor chapada escura, nome em branco com contraste). */
@Composable
private fun BrowseCard(category: Category, onClick: () -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .background(browseColor(category.id), MaterialTheme.shapes.medium)
            .clickable(onClick = onClick)
            .clearAndSetSemantics {
                contentDescription = category.name
                role = Role.Button
            }
            .padding(vertical = Spacing.md, horizontal = Spacing.sm),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        val icon = categoryIcon(category.id)
        if (icon != null) {
            Image(painterResource(icon), contentDescription = null, modifier = Modifier.size(64.dp))
        } else {
            Box(Modifier.size(64.dp), contentAlignment = Alignment.Center) {
                MurettaIcon(MurettaIcons.AllCategories, contentDescription = null, size = 36.dp, tint = Color.White)
            }
        }
        Text(
            category.name,
            style = MaterialTheme.typography.titleMedium,
            color = Color.White,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

/** Cor do cartão de categoria (a mesma dos apps iOS e RN). */
fun browseColor(id: String): Color = when (id) {
    "ferramentas" -> Color(0xFFBA2E2E)
    "eletrica" -> Color(0xFF8A6305)
    "hidraulica" -> Color(0xFF1A61BF)
    "tintas" -> Color(0xFF7D3BB8)
    "ferragens" -> Color(0xFF4D5C6E)
    "iluminacao" -> Color(0xFFCC610D)
    "casa" -> Color(0xFF218052)
    "utilidades" -> Color(0xFF0D7885)
    "jardim" -> Color(0xFF54781A)
    else -> listOf(Color(0xFF5856D6), Color(0xFF30B0C7), Color(0xFFD63A7C), Color(0xFF8E6B4E))[Math.floorMod(id.sumOf { it.code }, 4)]
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Results(
    viewModel: SearchViewModel,
    term: String,
    store: Store?,
    onOpenProduct: (Product) -> Unit,
    onPickTerm: (String) -> Unit,
) {
    val results = viewModel.results.collectAsLazyPagingItems()
    val offline by viewModel.offlineResults.collectAsStateWithLifecycle()
    val connectivity = LocalConnectivity.current
    val refresh = results.loadState.refresh
    LaunchedEffect(connectivity.isOnline) {
        if (connectivity.isOnline && refresh is LoadState.Error) results.retry()
    }
    val full: LazyGridItemSpanScope.() -> GridItemSpan = { GridItemSpan(maxLineSpan) }
    val empty = results.itemCount == 0
    val useOffline = empty && refresh is LoadState.Error && offline.isNotEmpty()

    LazyVerticalGrid(
        columns = productGridCells(),
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = Spacing.md, end = Spacing.md, top = Spacing.xs, bottom = Spacing.xl),
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
        verticalArrangement = Arrangement.spacedBy(Spacing.sm),
    ) {
        when {
            useOffline -> {
                item(key = "aviso-offline", span = full) {
                    StaleDataNotice(
                        if (refresh is LoadState.Error && refresh.error.toAppError().isConnectivity) {
                            "Sem conexão. Resultados entre os produtos já carregados."
                        } else {
                            "A busca do servidor falhou. Resultados entre os produtos já carregados."
                        },
                        onRetry = results::retry,
                    )
                }
                items(offline, key = { "o:${it.id}" }) { p -> ProductCard(p, onClick = { onOpenProduct(p) }) }
                return@LazyVerticalGrid
            }
            empty && refresh is LoadState.Loading -> items(6, contentType = { "esqueleto" }) { ProductCardSkeleton() }
            empty && refresh is LoadState.Error -> item(span = full) {
                ErrorMessage(refresh.error.toAppError(), onRetry = results::retry, title = "Não deu para buscar")
            }
            empty && refresh is LoadState.NotLoading && results.loadState.append.endOfPaginationReached && term.length >= SearchViewModel.MIN_CHARS -> item(span = full) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    StatusMessage(
                        icon = MurettaIcons.Sad,
                        title = "Nada encontrado para \"$term\"",
                        message = "Confira a escrita ou tente uma palavra mais simples${store?.let { ". Buscamos em ${it.name}" } ?: ""}.",
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.sm, Alignment.CenterHorizontally)) {
                        SearchViewModel.Popular.take(4).forEach { t ->
                            SuggestionChip(onClick = { onPickTerm(t) }, label = { Text(t) })
                        }
                    }
                }
            }
            !empty && refresh is LoadState.Error -> item(span = full) {
                StaleDataNotice("Não deu para atualizar. Mostrando a última busca salva.", onRetry = results::retry)
            }
        }
        resultItems(results, onOpenProduct)
        val append = results.loadState.append
        if (!empty && (append is LoadState.Loading || append is LoadState.Error)) {
            item(span = full) {
                PagingFooter(append is LoadState.Loading, (append as? LoadState.Error)?.error?.toAppError(), results::retry)
            }
        }
    }
}

private fun androidx.compose.foundation.lazy.grid.LazyGridScope.resultItems(
    results: LazyPagingItems<Product>,
    onOpenProduct: (Product) -> Unit,
) {
    items(results.itemCount, key = results.itemKey { it.id }, contentType = results.itemContentType { "produto" }) { i ->
        results[i]?.let { p -> ProductCard(p, onClick = { onOpenProduct(p) }) }
    }
}
