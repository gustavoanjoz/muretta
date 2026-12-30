package com.muretta.app.ui.store

import com.muretta.app.ui.catalog.productGridCells
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyGridItemSpanScope
import androidx.compose.foundation.lazy.grid.LazyGridScope
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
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
import com.muretta.app.core.network.AppError
import com.muretta.app.core.network.toAppError
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.Badge
import com.muretta.app.designsystem.component.ErrorMessage
import com.muretta.app.designsystem.component.OverlayTopBar
import com.muretta.app.designsystem.component.PagingFooter
import com.muretta.app.designsystem.component.SearchField
import com.muretta.app.designsystem.component.SkeletonBox
import com.muretta.app.designsystem.component.StaleDataNotice
import com.muretta.app.designsystem.component.StatusBarIcons
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.StoreAvatar
import com.muretta.app.designsystem.component.storeColor
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.catalog.ProductCard
import com.muretta.app.ui.catalog.ProductCardSkeleton
import com.muretta.app.ui.catalog.placeLine
import com.muretta.app.ui.shell.LocalConnectivity

/** Tela da loja: capa na cor dela, prazo, taxas, busca, filtro de categoria e a vitrine (30 produtos por vez, salvos no aparelho). */
@Composable
fun StoreScreen(onBack: () -> Unit, onOpenProduct: (String, String) -> Unit, viewModel: StoreViewModel = hiltViewModel()) {
    val store by viewModel.store.collectAsStateWithLifecycle()
    val headerError by viewModel.headerError.collectAsStateWithLifecycle()
    val products = viewModel.products.collectAsLazyPagingItems()
    val connectivity = LocalConnectivity.current
    var userRefreshing by rememberSaveable { mutableStateOf(false) }
    val refresh = products.loadState.refresh

    LaunchedEffect(refresh) { if (refresh !is LoadState.Loading) userRefreshing = false }
    LaunchedEffect(connectivity.isOnline) {
        if (connectivity.isOnline && (refresh is LoadState.Error || products.loadState.append is LoadState.Error)) products.retry()
        if (connectivity.isOnline && headerError != null) viewModel.loadStore()
    }

    val query by viewModel.query.collectAsStateWithLifecycle()
    val categoryId by viewModel.categoryId.collectAsStateWithLifecycle()
    val categories by viewModel.categories.collectAsStateWithLifecycle()
    val keyboard = LocalSoftwareKeyboardController.current
    val cover = store?.let { storeColor(it.name, it.brandColor) } ?: MurettaTheme.colors.brandDeep
    val grid = rememberLazyGridState()
    val titleAt = with(LocalDensity.current) { (CoverHeight - 10.dp).roundToPx() }
    val showsTitle by remember(titleAt) { derivedStateOf { grid.firstVisibleItemIndex > 0 || grid.firstVisibleItemScrollOffset > titleAt } }
    // Sobre a capa os ícones seguem a cor da loja; depois que ela sobe, o padrão do tema.
    StatusBarIcons(dark = if (showsTitle) null else cover.luminance() >= 0.5f)

    PullToRefreshBox(
        isRefreshing = userRefreshing,
        onRefresh = {
            userRefreshing = true
            products.refresh()
        },
        modifier = Modifier.fillMaxSize(),
    ) {
        LazyVerticalGrid(
            columns = productGridCells(),
            state = grid,
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = Spacing.md, end = Spacing.md, bottom = Spacing.xl),
            horizontalArrangement = Arrangement.spacedBy(Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            item(key = "capa", span = { GridItemSpan(maxLineSpan) }, contentType = "capa") {
                StoreHeader(store = store, error = headerError, cover = cover, onRetry = viewModel::loadStore)
            }
            if (store != null) {
                item(key = "busca", span = { GridItemSpan(maxLineSpan) }, contentType = "busca") {
                    SearchField(query, viewModel::setQuery, placeholder = "Buscar nesta loja", onSearch = { keyboard?.hide() })
                }
                if (categories.size > 1) {
                    item(key = "filtros", span = { GridItemSpan(maxLineSpan) }, contentType = "filtros") {
                        CategoryChips(categories, categoryId, viewModel::toggleCategory)
                    }
                }
            }
            productsSection(products, onOpenProduct, filtered = query.isNotBlank() || categoryId != null)
            item(key = "fim", span = { GridItemSpan(maxLineSpan) }) { Box(Modifier.navigationBarsPadding()) }
        }
        OverlayTopBar(title = store?.name.orEmpty(), showsTitle = showsTitle, onBack = onBack)
    }
}

private val CoverHeight = 120.dp

/** "Tudo" e as categorias que a loja vende. */
@Composable
private fun CategoryChips(categories: List<Category>, selected: String?, onSelect: (String?) -> Unit) {
    LazyRow(
        Modifier.bleedHorizontally(Spacing.md),
        contentPadding = PaddingValues(horizontal = Spacing.md),
        horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
    ) {
        item(key = "tudo") { FilterChip(selected = selected == null, onClick = { onSelect(null) }, label = { Text("Tudo") }) }
        items(categories, key = { it.id }) { c ->
            FilterChip(selected = selected == c.id, onClick = { onSelect(c.id) }, label = { Text(c.name) })
        }
    }
}

private fun LazyGridScope.productsSection(products: LazyPagingItems<Product>, onOpenProduct: (String, String) -> Unit, filtered: Boolean) {
    val refresh = products.loadState.refresh
    val empty = products.itemCount == 0
    val full: LazyGridItemSpanScope.() -> GridItemSpan = { GridItemSpan(maxLineSpan) }
    when {
        empty && refresh is LoadState.Loading -> items(6, contentType = { "esqueleto" }) { ProductCardSkeleton() }
        empty && refresh is LoadState.Error -> item(key = "erro", span = full) {
            ErrorMessage(refresh.error.toAppError(), onRetry = products::retry, title = "Não deu para abrir a vitrine")
        }
        empty && refresh is LoadState.NotLoading && products.loadState.append.endOfPaginationReached -> item(key = "vazio", span = full) {
            StatusMessage(
                icon = MurettaIcons.Package,
                title = if (filtered) "Nada encontrado nesta loja" else "Vitrine vazia por enquanto",
                message = if (filtered) "Confira a escrita, tente uma palavra mais simples ou veja tudo da loja." else "Esta loja ainda não cadastrou produtos. Veja outras lojas perto de você.",
            )
        }
        !empty && refresh is LoadState.Error -> item(key = "aviso", span = full) {
            StaleDataNotice(
                message = if (refresh.error.toAppError().isConnectivity) "Sem conexão. Preços e estoque podem ter mudado." else "Não deu para atualizar a vitrine.",
                onRetry = products::retry,
            )
        }
    }
    items(
        count = products.itemCount,
        key = products.itemKey { it.id },
        contentType = products.itemContentType { "produto" },
    ) { index ->
        val product = products[index] ?: return@items
        ProductCard(product, onClick = { onOpenProduct(product.id, product.storeId) })
    }
    val append = products.loadState.append
    if (!empty && (append is LoadState.Loading || append is LoadState.Error)) {
        item(key = "rodape", span = full) {
            PagingFooter(append is LoadState.Loading, (append as? LoadState.Error)?.error?.toAppError(), products::retry)
        }
    }
}

/** Ocupa também a margem lateral da grade (capa de borda a borda). */
private fun Modifier.bleedHorizontally(margin: Dp): Modifier = layout { measurable, constraints ->
    val extra = margin.roundToPx() * 2
    val width = constraints.maxWidth + extra
    val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
    layout(constraints.maxWidth, placeable.height) { placeable.place(-extra / 2, 0) }
}

@Composable
private fun StoreHeader(store: Store?, error: AppError?, cover: Color, onRetry: () -> Unit) {
    // A grade tem margem lateral: a capa volta para as bordas da tela.
    Column(Modifier.fillMaxWidth().padding(bottom = Spacing.md)) {
        Box(
            Modifier
                .bleedHorizontally(Spacing.md)
                .background(Brush.verticalGradient(listOf(cover, cover.copy(alpha = 0.85f)))),
        ) {
            Box(Modifier.statusBarsPadding().height(CoverHeight).fillMaxWidth())
        }
        when {
            store != null -> StoreInfo(store)
            error != null -> ErrorMessage(error, onRetry = onRetry, title = "Não deu para abrir a loja")
            else -> Column(Modifier.padding(top = Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                SkeletonBox(Modifier.size(64.dp), CircleShape)
                SkeletonBox(Modifier.width(200.dp).height(24.dp))
                SkeletonBox(Modifier.width(260.dp).height(14.dp))
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StoreInfo(store: Store) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        StoreAvatar(
            store.name,
            store.brandColor,
            size = 72.dp,
            logoUrl = store.logoUrl,
            modifier = Modifier
                .offset(y = (-36).dp)
                .border(3.dp, MaterialTheme.colorScheme.surface, CircleShape),
        )
        Column(Modifier.offset(y = (-28).dp), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
            Text(store.name, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
            val place = store.placeLine()
            if (place.isNotEmpty()) {
                Text(place, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
                verticalArrangement = Arrangement.spacedBy(Spacing.sm),
                modifier = Modifier.padding(top = Spacing.xs),
            ) {
                val neutral = MaterialTheme.colorScheme.surfaceContainerHigh
                val onNeutral = MaterialTheme.colorScheme.onSurfaceVariant
                if (store.isOpen) {
                    Badge("Aberta", MurettaTheme.colors.successContainer, MurettaTheme.colors.onSuccessContainer)
                } else {
                    Badge("Fechada agora", neutral, onNeutral)
                }
                Badge("${store.etaMinutes} min", neutral, onNeutral, icon = MurettaIcons.Clock)
                Badge(
                    if (store.deliveryFeeCents == 0) "Entrega grátis" else "Entrega ${formatMoney(store.deliveryFeeCents)}",
                    neutral,
                    onNeutral,
                    icon = MurettaIcons.Motorcycle,
                )
                if (store.minOrderCents > 0) Badge("Mínimo ${formatMoney(store.minOrderCents)}", neutral, onNeutral)
                store.freeDeliveryOverCents?.let {
                    Badge("Frete grátis acima de ${formatMoney(it)}", MurettaTheme.colors.successContainer, MurettaTheme.colors.onSuccessContainer, icon = MurettaIcons.Package)
                }
            }
            if (!store.deliversHere) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                    MurettaIcon(MurettaIcons.Info, contentDescription = null, size = 16.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(
                        "Esta loja não entrega no seu endereço.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}
