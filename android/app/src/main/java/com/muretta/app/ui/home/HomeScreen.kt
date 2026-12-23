package com.muretta.app.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.ui.draw.drawBehind
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.paging.LoadState
import androidx.paging.compose.LazyPagingItems
import androidx.paging.compose.collectAsLazyPagingItems
import androidx.paging.compose.itemContentType
import androidx.paging.compose.itemKey
import com.muretta.app.R
import com.muretta.app.core.model.Address
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.network.toAppError
import com.muretta.app.designsystem.component.CategoryTile
import com.muretta.app.designsystem.component.ErrorMessage
import com.muretta.app.designsystem.component.StatusBarIcons
import com.muretta.app.designsystem.component.StatusBarScrim
import com.muretta.app.designsystem.component.PagingFooter
import com.muretta.app.designsystem.component.SectionTitle
import com.muretta.app.designsystem.component.StaleDataNotice
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.UserAvatar
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.MinTouch
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.isHugeText
import com.muretta.app.designsystem.theme.isLargeText
import com.muretta.app.ui.catalog.ProductCard
import com.muretta.app.ui.catalog.StoreRow
import com.muretta.app.ui.catalog.StoreRowSkeleton
import com.muretta.app.ui.catalog.shelfCardWidth
import com.muretta.app.ui.shell.LocalConnectivity
import kotlinx.coroutines.delay
import java.io.File

/**
 * Aba Início, na ordem do iOS: topo da marca (símbolo · endereço · conta) com o carrossel de banners,
 * categorias 2x5 com "Todas" por último, "Peça de novo", "Para o seu projeto", vitrines e
 * "Lojas perto de você" (paginadas, 20 por vez, guardadas no aparelho).
 */
@Composable
fun HomeScreen(
    contentPadding: PaddingValues,
    onOpenStore: (String) -> Unit,
    onOpenProduct: (productId: String, storeId: String) -> Unit,
    onOpenCategory: (id: String, name: String, storeId: String?) -> Unit,
    onOpenAllCategories: () -> Unit,
    onOpenAccount: () -> Unit,
    onOpenAddresses: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel(),
) {
    val list = rememberLazyListState()
    // O roxo vai até 60% do topo: passou disso, a barra de status volta ao padrão e ganha fundo.
    val pastHeader by remember {
        derivedStateOf {
            list.firstVisibleItemIndex > 0 ||
                list.firstVisibleItemScrollOffset > (list.layoutInfo.visibleItemsInfo.firstOrNull()?.size ?: Int.MAX_VALUE) * 0.55f
        }
    }
    StatusBarIcons(dark = if (pastHeader) null else false)
    val categories by viewModel.categories.collectAsStateWithLifecycle()
    val userInitials by viewModel.userInitials.collectAsStateWithLifecycle()
    val userPhoto by viewModel.userPhoto.collectAsStateWithLifecycle()
    val address by viewModel.address.collectAsStateWithLifecycle()
    val stores = viewModel.stores.collectAsLazyPagingItems()
    val connectivity = LocalConnectivity.current
    var userRefreshing by rememberSaveable { mutableStateOf(false) }

    val refresh = stores.loadState.refresh
    LaunchedEffect(refresh) {
        if (refresh !is LoadState.Loading) userRefreshing = false
    }

    // A internet voltou e a última tentativa falhou: tenta de novo sozinho.
    LaunchedEffect(connectivity.isOnline) {
        if (connectivity.isOnline && (refresh is LoadState.Error || stores.loadState.append is LoadState.Error)) {
            stores.retry()
            viewModel.refreshCategories()
        }
    }

    // Loja da Início para as categorias: a primeira aberta que entrega no ponto.
    val homeStoreId by viewModel.homeStoreId.collectAsStateWithLifecycle()
    val homeStore by viewModel.homeStore.collectAsStateWithLifecycle()
    val shelves by viewModel.shelves.collectAsStateWithLifecycle()
    val reorder by viewModel.reorder.collectAsStateWithLifecycle()

    // O "chega até" do banner anda com o relógio, só enquanto a tela está visível.
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LifecycleResumeEffect(Unit) {
        now = System.currentTimeMillis()
        onPauseOrDispose { }
    }
    LaunchedEffect(now) {
        delay(60_000)
        now = System.currentTimeMillis()
    }
    val banners = remember(homeStore, categories, now) { homeBanners(homeStore, categories, now) }

    PullToRefreshBox(
        isRefreshing = userRefreshing,
        onRefresh = {
            userRefreshing = true
            stores.refresh()
            viewModel.refreshCategories()
            viewModel.refreshShelves()
        },
        modifier = Modifier.fillMaxSize(),
    ) {
        LazyColumn(
            state = list,
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(bottom = contentPadding.calculateBottomPadding() + Spacing.lg),
        ) {
            item(key = "topo", contentType = "topo") {
                HomeHeader(
                    address = address,
                    userInitials = userInitials,
                    userPhoto = userPhoto,
                    banners = banners,
                    onOpenAccount = onOpenAccount,
                    onOpenAddresses = onOpenAddresses,
                    onOpenCategory = { onOpenCategory(it.id, it.name, homeStoreId) },
                )
            }
            item(key = "categorias", contentType = "categorias") {
                CategoryGrid(
                    categories = categories,
                    onOpen = { onOpenCategory(it.id, it.name, homeStoreId) },
                    onOpenAll = onOpenAllCategories,
                )
            }
            shelf("de-novo", "Peça de novo", reorder, homeStore, onOpenProduct)
            item(key = "projetos", contentType = "projetos") {
                ProjectsShelf(categories, onOpen = { onOpenCategory(it.id, it.name, homeStoreId) }, modifier = Modifier.padding(top = Spacing.lg))
            }
            shelf("destaques", "Destaques", shelves.featured, homeStore, onOpenProduct)
            shelf("ate-20", "Até R$ 20", shelves.upTo20, homeStore, onOpenProduct)
            item(key = "lojas-titulo", contentType = "titulo") {
                SectionTitle("Lojas perto de você", Modifier.padding(top = Spacing.lg, bottom = Spacing.sm))
            }
            storesSection(stores, onOpenStore)
        }
        StatusBarScrim(visible = pastHeader)
    }
}

/** Vitrine horizontal de produtos (some se estiver vazia). */
private fun LazyListScope.shelf(
    key: String,
    title: String,
    products: List<Product>,
    store: Store?,
    onOpenProduct: (String, String) -> Unit,
) {
    if (products.isEmpty()) return
    item(key = key, contentType = "vitrine") {
        Column(Modifier.padding(top = Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            SectionTitle(title)
            LazyRow(
                contentPadding = PaddingValues(horizontal = Spacing.md),
                horizontalArrangement = Arrangement.spacedBy(Spacing.md),
            ) {
                items(products, key = { it.id }, contentType = { "produto" }) { product ->
                    ProductCard(
                        product,
                        onClick = { onOpenProduct(product.id, product.storeId) },
                        store = store,
                        modifier = Modifier.width(shelfCardWidth()),
                    )
                }
            }
        }
    }
}

private fun LazyListScope.storesSection(stores: LazyPagingItems<Store>, onOpenStore: (String) -> Unit) {
    val refresh = stores.loadState.refresh
    val empty = stores.itemCount == 0
    when {
        empty && refresh is LoadState.Loading -> items(5, contentType = { "esqueleto" }) { StoreRowSkeleton() }
        empty && refresh is LoadState.Error -> item(key = "lojas-erro") {
            ErrorMessage(refresh.error.toAppError(), onRetry = stores::retry)
        }
        empty && refresh is LoadState.NotLoading && stores.loadState.append.endOfPaginationReached -> item(key = "lojas-vazio") {
            StatusMessage(
                icon = MurettaIcons.Store,
                title = "Nenhuma loja por perto ainda",
                message = "Estamos chegando no seu bairro. Puxe para atualizar ou volte mais tarde.",
                actionLabel = "Atualizar",
                onAction = stores::refresh,
            )
        }
        !empty && refresh is LoadState.Error -> item(key = "lojas-aviso") {
            StaleDataNotice(
                message = if (refresh.error.toAppError().isConnectivity) {
                    "Sem conexão. Mostrando as lojas salvas no aparelho."
                } else {
                    "Não deu para atualizar. Mostrando as lojas salvas."
                },
                onRetry = stores::retry,
                modifier = Modifier.padding(horizontal = Spacing.md, vertical = Spacing.xs),
            )
        }
    }

    items(
        count = stores.itemCount,
        key = stores.itemKey { it.id },
        contentType = stores.itemContentType { "loja" },
    ) { index ->
        val store = stores[index] ?: return@items
        Column {
            StoreRow(store, onClick = { onOpenStore(store.id) })
            if (index < stores.itemCount - 1) {
                HorizontalDivider(Modifier.padding(start = 80.dp), color = MaterialTheme.colorScheme.outlineVariant)
            }
        }
    }

    val append = stores.loadState.append
    if (!empty && (append is LoadState.Loading || append is LoadState.Error)) {
        item(key = "lojas-rodape", contentType = "rodape") {
            PagingFooter(
                loading = append is LoadState.Loading,
                error = (append as? LoadState.Error)?.error?.toAppError(),
                onRetry = stores::retry,
            )
        }
    }
}

/** Topo roxo da marca, com o carrossel, que se apaga até a cor do fundo. */
@Composable
private fun HomeHeader(
    address: Address?,
    userInitials: String?,
    userPhoto: File?,
    banners: List<HomeBanner>,
    onOpenAccount: () -> Unit,
    onOpenAddresses: () -> Unit,
    onOpenCategory: (Category) -> Unit,
) {
    val huge = isHugeText()
    val colors = MurettaTheme.colors
    val canvas = MaterialTheme.colorScheme.surface
    Box(
        Modifier
            .fillMaxWidth()
            .drawBehind {
                // Desenhado à mão e um pouco além da borda: com o degradê terminando na borda, a
                // última linha saía roxa em algumas GPUs.
                drawRect(
                    Brush.verticalGradient(
                        0f to colors.brandDeep,
                        0.45f to colors.brandFill,
                        0.6f to colors.brandFill,
                        0.97f to canvas,
                        1f to canvas,
                        endY = size.height * 1.02f,
                    ),
                )
            },
    ) {
        Column(
            Modifier
                .statusBarsPadding()
                .padding(top = Spacing.sm, bottom = Spacing.lg),
            verticalArrangement = Arrangement.spacedBy(Spacing.md),
        ) {
            Row(
                Modifier.padding(horizontal = Spacing.md),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                // Símbolo da marca (tijolo correndo), como no iOS.
                Icon(
                    painterResource(R.drawable.ic_simbolo),
                    contentDescription = "Muretta",
                    tint = Color.Unspecified,
                    modifier = Modifier
                        .size(width = 56.dp, height = 32.dp)
                        .semantics { heading() },
                )
                if (huge) {
                    Spacer(Modifier.weight(1f))
                } else {
                    Box(Modifier.weight(1f), contentAlignment = Alignment.Center) { AddressPill(address, onOpenAddresses) }
                }
                UserAvatar(
                    initials = userInitials.orEmpty(),
                    photo = userPhoto,
                    size = MinTouch,
                    onBrand = true,
                    modifier = Modifier
                        .border(1.5.dp, Color.White.copy(alpha = 0.6f), CircleShape)
                        .clip(CircleShape)
                        .clickable(onClick = onOpenAccount)
                        .clearAndSetSemantics {
                            contentDescription = if (userInitials == null) "Sua conta, você não entrou" else "Sua conta"
                            role = Role.Button
                        },
                )
            }
            // Letra muito grande: o endereço ganha uma linha só dele.
            if (huge) AddressPill(address, onOpenAddresses, Modifier.padding(horizontal = Spacing.md))
            HomeBannerCarousel(banners, onOpenCategory = onOpenCategory)
        }
    }
}

/** Endereço de entrega no topo; toque para trocar. */
@Composable
private fun AddressPill(address: Address?, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val place = address?.shortLine?.takeIf { it.isNotBlank() } ?: "Informe seu endereço"
    Row(
        modifier
            .heightIn(min = MinTouch)
            .clip(RoundedCornerShape(24.dp))
            .background(Color.White.copy(alpha = 0.2f))
            .clickable(onClick = onClick)
            .clearAndSetSemantics {
                contentDescription = if (address == null) "Informe seu endereço de entrega" else "Entregar em $place. Trocar endereço"
                role = Role.Button
            }
            .padding(horizontal = Spacing.md, vertical = Spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        MurettaIcon(MurettaIcons.MapPinFill, contentDescription = null, size = 16.dp, tint = Color.White)
        Text(
            place,
            style = MaterialTheme.typography.titleSmall,
            color = Color.White,
            maxLines = if (isLargeText()) 2 else 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f, fill = false),
        )
        MurettaIcon(MurettaIcons.CaretDown, contentDescription = null, size = 14.dp, tint = Color.White)
    }
}

/** Categorias em 2 linhas de 5 (3 ou 2 colunas com letra grande), "Todas" por último. */
@Composable
private fun CategoryGrid(categories: List<Category>, onOpen: (Category) -> Unit, onOpenAll: () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        SectionTitle("Categorias")
        BoxWithConstraints(Modifier.fillMaxWidth().padding(top = Spacing.sm)) {
            val fontScale = LocalDensity.current.fontScale
            val columns = when {
                fontScale >= 1.6f -> 2
                fontScale >= 1.3f -> 3
                else -> 5
            }
            val gap = Spacing.sm
            val cell = (maxWidth - Spacing.md * 2 - gap * (columns - 1)) / columns
            // Grade sempre completa: 10 casas em 5 ou 2 colunas, 9 em 3 colunas.
            val shown = categories.take(if (columns == 3) 8 else 9)
            val tile = minOf(cell, 96.dp)
            val cells: List<Category?> = shown + null // null = "Todas"
            // Cada coluna inclui o espaço entre os quadrados, para o nome usar essa largura também
            // ("Ferramentas" não cabe só na largura do quadrado num celular de 360 dp).
            Column(Modifier.padding(horizontal = Spacing.md - gap / 2), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
                cells.chunked(columns).forEach { row ->
                    Row {
                        row.forEach { category ->
                            Column(
                                Modifier
                                    .width(cell + gap)
                                    .clickable { if (category != null) onOpen(category) else onOpenAll() }
                                    .clearAndSetSemantics {
                                        contentDescription = category?.name ?: "Todas as categorias"
                                        role = Role.Button
                                    },
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(Spacing.xs),
                            ) {
                                if (category != null) {
                                    CategoryTile(category.id, category.name, size = tile)
                                } else {
                                    Box(
                                        Modifier
                                            .size(tile)
                                            .background(MaterialTheme.colorScheme.surfaceContainerHigh, MaterialTheme.shapes.large),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        MurettaIcon(MurettaIcons.AllCategories, contentDescription = null, size = tile * 0.42f, tint = MaterialTheme.colorScheme.onSurfaceVariant, scales = false)
                                    }
                                }
                                // Diminui a letra até caber ("Ferramentas" sem quebrar no meio da palavra).
                                BasicText(
                                    category?.name ?: "Todas",
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        textAlign = TextAlign.Center,
                                        letterSpacing = (-0.2).sp,
                                        color = MaterialTheme.colorScheme.onSurface,
                                    ),
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                    autoSize = TextAutoSize.StepBased(minFontSize = 8.sp, maxFontSize = 11.sp, stepSize = 0.5.sp),
                                    modifier = Modifier.fillMaxWidth(),
                                )
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(Spacing.xs))
    }
}
