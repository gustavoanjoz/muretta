package com.muretta.app.ui.category

import com.muretta.app.ui.catalog.productGridCells
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.material3.Scaffold
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.paging.LoadState
import androidx.paging.compose.collectAsLazyPagingItems
import androidx.paging.compose.itemContentType
import androidx.paging.compose.itemKey
import com.muretta.app.core.network.toAppError
import com.muretta.app.designsystem.component.ErrorMessage
import com.muretta.app.designsystem.component.PagingFooter
import com.muretta.app.designsystem.component.StaleDataNotice
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.ui.catalog.ProductCard
import com.muretta.app.ui.catalog.ProductCardSkeleton
import com.muretta.app.ui.common.MurettaTopBar
import com.muretta.app.ui.shell.LocalConnectivity

/** Produtos de uma categoria na loja da Início. */
@Composable
fun CategoryScreen(onBack: () -> Unit, onOpenProduct: (String, String) -> Unit, viewModel: CategoryViewModel = hiltViewModel()) {
    val scroll = TopAppBarDefaults.pinnedScrollBehavior()
    Scaffold(
        modifier = Modifier.nestedScroll(scroll.nestedScrollConnection),
        topBar = { MurettaTopBar(viewModel.route.categoryName, onBack = onBack, scrollBehavior = scroll) },
    ) { padding ->
        val flow = viewModel.products
        if (flow == null) {
            StatusMessage(
                icon = MurettaIcons.Store,
                title = "Nenhuma loja aberta por perto",
                message = "Quando uma loja que entrega no seu endereço abrir, os produtos de ${viewModel.route.categoryName} aparecem aqui.",
                actionLabel = "Voltar",
                onAction = onBack,
                modifier = Modifier.padding(padding),
            )
            return@Scaffold
        }
        val products = flow.collectAsLazyPagingItems()
        val connectivity = LocalConnectivity.current
        val refresh = products.loadState.refresh
        LaunchedEffect(connectivity.isOnline) {
            if (connectivity.isOnline && (refresh is LoadState.Error || products.loadState.append is LoadState.Error)) products.retry()
        }
        val empty = products.itemCount == 0
        LazyVerticalGrid(
            columns = productGridCells(),
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(
                start = Spacing.md,
                end = Spacing.md,
                top = padding.calculateTopPadding() + Spacing.sm,
                bottom = padding.calculateBottomPadding() + Spacing.xl,
            ),
            horizontalArrangement = Arrangement.spacedBy(Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            val full: androidx.compose.foundation.lazy.grid.LazyGridItemSpanScope.() -> GridItemSpan = { GridItemSpan(maxLineSpan) }
            when {
                empty && refresh is LoadState.Loading -> items(6, contentType = { "esqueleto" }) { ProductCardSkeleton() }
                empty && refresh is LoadState.Error -> item(span = full) {
                    ErrorMessage(refresh.error.toAppError(), onRetry = products::retry)
                }
                empty && refresh is LoadState.NotLoading && products.loadState.append.endOfPaginationReached -> item(span = full) {
                    StatusMessage(
                        icon = MurettaIcons.Package,
                        title = "Nada em ${viewModel.route.categoryName} por aqui",
                        message = "A loja mais perto ainda não tem produtos desta categoria. Veja outras lojas na Início.",
                        actionLabel = "Voltar",
                        onAction = onBack,
                    )
                }
                !empty && refresh is LoadState.Error -> item(span = full) {
                    StaleDataNotice("Sem conexão. Preços e estoque podem ter mudado.", onRetry = products::retry)
                }
            }
            items(products.itemCount, key = products.itemKey { it.id }, contentType = products.itemContentType { "produto" }) { i ->
                products[i]?.let { p -> ProductCard(p, onClick = { onOpenProduct(p.id, p.storeId) }) }
            }
            val append = products.loadState.append
            if (!empty && (append is LoadState.Loading || append is LoadState.Error)) {
                item(span = full) {
                    PagingFooter(append is LoadState.Loading, (append as? LoadState.Error)?.error?.toAppError(), products::retry)
                }
            }
        }
    }
}
