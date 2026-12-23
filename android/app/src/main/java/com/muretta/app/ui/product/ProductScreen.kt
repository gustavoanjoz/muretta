package com.muretta.app.ui.product

import android.content.Context
import android.content.Intent
import androidx.annotation.DrawableRes
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.Badge
import com.muretta.app.designsystem.component.MurettaTextButton
import com.muretta.app.designsystem.component.PriceText
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.QuantityStepper
import com.muretta.app.designsystem.component.RemoteImage
import com.muretta.app.designsystem.component.StatusBarIcons
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.StoreAvatar
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Bricolage
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.MinTouch
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.isLargeText
import com.muretta.app.ui.catalog.ProductCard
import com.muretta.app.ui.catalog.shelfCardWidth

/**
 * Produto, como no iOS: foto em largura total atrás da barra de status, conteúdo numa folha de cantos
 * curvos que sobe por cima dela, e barra fixa embaixo com quantidade e "Adicionar · total".
 */
@Composable
fun ProductScreen(
    onBack: () -> Unit,
    onOpenStore: (String) -> Unit,
    onOpenCart: () -> Unit,
    onOpenProduct: (productId: String, storeId: String) -> Unit,
    viewModel: ProductViewModel = hiltViewModel(),
) {
    val product by viewModel.product.collectAsStateWithLifecycle()
    val store by viewModel.store.collectAsStateWithLifecycle()
    val inCart by viewModel.inCart.collectAsStateWithLifecycle()
    val related by viewModel.related.collectAsStateWithLifecycle()
    val loaded by viewModel.loaded.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val categories by viewModel.categories.collectAsStateWithLifecycle()
    var quantity by rememberSaveable { mutableIntStateOf(1) }
    var askReplace by rememberSaveable { mutableStateOf<String?>(null) }
    // Aviso próprio da tela, acima da barra de Adicionar (o da moldura ficaria por cima dela).
    val snackbar = remember { SnackbarHostState() }
    val haptics = LocalHapticFeedback.current

    LaunchedEffect(Unit) {
        viewModel.events.collect { event ->
            when (event) {
                is ProductEvent.Added -> {
                    haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                    quantity = 1
                    val text = if (event.quantity == 1) "Adicionado ao carrinho" else "${event.quantity} adicionados ao carrinho"
                    val result = snackbar.showSnackbar(text, actionLabel = "Ver carrinho", duration = SnackbarDuration.Short)
                    if (result == SnackbarResult.ActionPerformed) onOpenCart()
                }
                is ProductEvent.AskReplaceCart -> askReplace = event.currentStoreName
            }
        }
    }

    val current = product
    val scroll = rememberScrollState()
    val hero = heroHeight()
    // O nome entra na barra (com fundo) só depois que o título da folha passou por baixo dela.
    val titleAt = with(LocalDensity.current) { (hero - SheetOverlap - BarHeight).toPx() }
    val showsTitle by remember(titleAt) { derivedStateOf { scroll.value > titleAt } }
    // A foto tem fundo branco também no tema escuro: ícones escuros por cima dela.
    StatusBarIcons(dark = if (current?.imageUrl != null && !showsTitle) true else null)

    Scaffold(
        contentWindowInsets = WindowInsets(0),
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            if (current != null) {
                AddBar(
                    product = current,
                    quantity = quantity,
                    onQuantity = { quantity = it.coerceIn(1, ProductViewModel.MaxQuantity) },
                    enabled = store != null && (current.stockQty == null || current.stockQty > 0),
                    outOfStock = current.stockQty != null && current.stockQty <= 0,
                    onAdd = { viewModel.add(quantity) },
                )
            }
        },
    ) { padding ->
        if (current == null) {
            // Ainda lendo o banco (instantâneo): nada na tela, para não piscar "não encontrado".
            if (loaded) {
                StatusMessage(
                    icon = MurettaIcons.Package,
                    title = "Produto não encontrado",
                    message = "Ele pode ter saído da vitrine. Volte e abra a loja de novo.",
                    actionLabel = "Voltar",
                    onAction = onBack,
                    modifier = Modifier.statusBarsPadding(),
                )
            }
            return@Scaffold
        }
        Box(Modifier.fillMaxSize().padding(padding)) {
            // Espaço negativo: a folha sobe por cima da foto.
            Column(Modifier.fillMaxSize().verticalScroll(scroll), verticalArrangement = Arrangement.spacedBy(-SheetOverlap)) {
                HeroPhoto(current, hero, scroll)
                Surface(
                    shape = RoundedCornerShape(topStart = SheetOverlap, topEnd = SheetOverlap),
                    color = MaterialTheme.colorScheme.surface,
                    shadowElevation = 8.dp,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(Modifier.padding(vertical = Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.lg)) {
                        ProductInfo(current, categories.firstOrNull { it.id == current.categoryId }?.name, inCart)
                        store?.let { StoreCard(it, onOpen = { onOpenStore(it.id) }) }
                        if (current.description.isNotBlank()) Description(current.description)
                        if (related.isNotEmpty()) Related(related, onOpenProduct)
                    }
                }
            }
            ProductTopBar(
                title = current.name,
                showsTitle = showsTitle,
                onBack = onBack,
                onShare = { context.share(shareText(current, store)) },
            )
        }
    }

    askReplace?.let { currentStore ->
        AlertDialog(
            onDismissRequest = { askReplace = null },
            title = { Text("Começar um carrinho novo?") },
            text = {
                Text(
                    "Seu carrinho tem itens de $currentStore. Cada pedido é de uma loja só; para adicionar " +
                        "de ${store?.name ?: "outra loja"}, os itens atuais saem.",
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    askReplace = null
                    viewModel.add(quantity, replace = true)
                }) { Text("Limpar e adicionar", color = MurettaTheme.colors.dangerText) }
            },
            dismissButton = {
                TextButton(onClick = { askReplace = null }) { Text("Manter o atual", color = MurettaTheme.colors.brandText) }
            },
        )
    }
}

/** Quanto a folha sobe por cima da foto; é também o raio dos cantos dela. */
private val SheetOverlap = 28.dp
private val BarHeight = 64.dp

/**
 * Foto quadrada, até 55% da altura da tela (celular pequeno ainda mostra o preço). Com letra grande,
 * até 35%, para nome e preço aparecerem sem rolar. Mais a barra de status e a barra do topo.
 */
@Composable
private fun heroHeight(): Dp {
    val density = LocalDensity.current
    val window = LocalWindowInfo.current.containerSize
    val (width, height) = with(density) { window.width.toDp() to window.height.toDp() }
    val top = WindowInsets.statusBars.asPaddingValues().calculateTopPadding()
    return minOf(width, height * if (isLargeText()) 0.35f else 0.55f) + top
}

/** Foto em largura total, atrás da barra de status; sobe na metade da velocidade ao rolar. */
@Composable
private fun HeroPhoto(product: Product, height: Dp, scroll: ScrollState) {
    val top = WindowInsets.statusBars.asPaddingValues().calculateTopPadding()
    val background = if (product.imageUrl != null) Color.White else MurettaTheme.colors.placeholder
    Box(
        Modifier
            .fillMaxWidth()
            .height(height)
            // Lido só na camada gráfica: rolar não recompõe a tela.
            .graphicsLayer { translationY = scroll.value * 0.5f }
            .background(background),
    ) {
        RemoteImage(
            url = product.imageUrl,
            contentDescription = "Foto de ${product.name}",
            background = background,
            modifier = Modifier
                .fillMaxSize()
                .padding(start = Spacing.xl, end = Spacing.xl, top = top + Spacing.md, bottom = SheetOverlap + Spacing.md),
        )
    }
}

/** Voltar e compartilhar sobre a foto; ganha fundo e o nome do produto quando o título some. */
@Composable
private fun ProductTopBar(title: String, showsTitle: Boolean, onBack: () -> Unit, onShare: () -> Unit) {
    val alpha by animateFloatAsState(if (showsTitle) 1f else 0f, label = "barra")
    val surface = MaterialTheme.colorScheme.surface
    Row(
        Modifier
            .fillMaxWidth()
            .drawBehind { drawRect(surface, alpha = alpha) }
            .statusBarsPadding()
            .heightIn(min = BarHeight)
            .padding(horizontal = Spacing.sm),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
    ) {
        val buttons = IconButtonDefaults.filledIconButtonColors(
            containerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
            contentColor = MaterialTheme.colorScheme.onSurface,
        )
        FilledIconButton(onClick = onBack, colors = buttons, modifier = Modifier.size(MinTouch)) {
            MurettaIcon(MurettaIcons.Back, contentDescription = "Voltar")
        }
        Text(
            title,
            style = MaterialTheme.typography.titleMedium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            textAlign = TextAlign.Center,
            // O leitor de tela já lê o nome na folha.
            modifier = Modifier.weight(1f).graphicsLayer { this.alpha = alpha }.clearAndSetSemantics { },
        )
        FilledIconButton(onClick = onShare, colors = buttons, modifier = Modifier.size(MinTouch)) {
            MurettaIcon(MurettaIcons.Share, contentDescription = "Compartilhar")
        }
    }
}

private fun shareText(product: Product, store: Store?): String =
    "${product.name} por ${formatMoney(product.priceCents)}${store?.let { " na ${it.name}" }.orEmpty()}, na Muretta."

private fun Context.share(text: String) {
    val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
    startActivity(Intent.createChooser(send, null))
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ProductInfo(product: Product, categoryName: String?, inCart: Int) {
    Column(Modifier.padding(horizontal = Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        if (categoryName != null) {
            Text(
                categoryName.uppercase(),
                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold, letterSpacing = 0.05.em),
                color = MurettaTheme.colors.brandText,
            )
        }
        Text(
            product.name,
            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.ExtraBold),
            modifier = Modifier.semantics { heading() },
        )
        product.brand?.takeIf { it.isNotBlank() }?.let {
            Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        FlowRow(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalArrangement = Arrangement.spacedBy(Spacing.xs),
            itemVerticalAlignment = Alignment.CenterVertically,
        ) {
            Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                PriceText(product.priceCents, style = MaterialTheme.typography.headlineMedium)
                Text(
                    "por ${product.unit}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(bottom = 4.dp),
                )
            }
            if (inCart > 0) {
                Badge(
                    "$inCart no carrinho",
                    MurettaTheme.colors.successContainer,
                    MurettaTheme.colors.onSuccessContainer,
                    icon = MurettaIcons.CartFill,
                )
            }
        }
    }
}

/** Quem vende, prazo e entrega num cartão só; toque abre a loja. */
@Composable
private fun StoreCard(store: Store, onOpen: () -> Unit) {
    val delivery = if (store.deliveryFeeCents == 0) "Entrega grátis" else formatMoney(store.deliveryFeeCents)
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val large = isLargeText()
    Row(
        Modifier
            .padding(horizontal = Spacing.md)
            .fillMaxWidth()
            .clip(CardShape)
            .background(MaterialTheme.colorScheme.surfaceContainer)
            .clickable(onClick = onOpen)
            .clearAndSetSemantics {
                contentDescription = "Vendido por ${store.name}, " +
                    (if (store.isOpen) "entrega em ${store.etaMinutes} minutos, $delivery" else "loja fechada agora") + ". Ver a loja"
                role = Role.Button
            }
            .padding(Spacing.md),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        StoreAvatar(store.name, store.brandColor, size = 44.dp, logoUrl = store.logoUrl)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(store.name, style = MaterialTheme.typography.titleSmall, maxLines = if (large) 3 else 1, overflow = TextOverflow.Ellipsis)
            if (store.isOpen) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                    IconLine(MurettaIcons.Clock, "${store.etaMinutes} min", muted)
                    IconLine(MurettaIcons.Motorcycle, delivery, if (store.deliveryFeeCents == 0) MurettaTheme.colors.successText else muted)
                }
            } else {
                IconLine(MurettaIcons.Clock, "Fechada agora", muted)
            }
        }
        MurettaIcon(MurettaIcons.CaretRight, contentDescription = null, size = 16.dp, tint = muted)
    }
}

@Composable
private fun IconLine(@DrawableRes icon: Int, text: String, color: Color) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        MurettaIcon(icon, contentDescription = null, size = 14.dp, tint = color)
        Text(text, style = MaterialTheme.typography.bodySmall, color = color)
    }
}

/** Descrição com "Ler mais" quando é longa (com letra grande aparece inteira). */
@Composable
private fun Description(text: String) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    val collapsible = text.length > 180 && !isLargeText()
    Column(Modifier.padding(horizontal = Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        Text("Sobre o produto", style = MaterialTheme.typography.titleMedium.copy(fontFamily = Bricolage), modifier = Modifier.semantics { heading() })
        Text(
            text,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = if (collapsible && !expanded) 4 else Int.MAX_VALUE,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.animateContentSize(),
        )
        if (collapsible) {
            // Tira o recuo do botão de texto, para alinhar com a descrição.
            MurettaTextButton(if (expanded) "Ler menos" else "Ler mais", onClick = { expanded = !expanded }, modifier = Modifier.offset(x = (-12).dp))
        }
    }
}

/** "Combina com": outros produtos da mesma categoria e loja, já baixados (não faz pedido extra). */
@Composable
private fun Related(products: List<Product>, onOpenProduct: (productId: String, storeId: String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        Text(
            "Combina com",
            style = MaterialTheme.typography.titleMedium.copy(fontFamily = Bricolage),
            modifier = Modifier.padding(horizontal = Spacing.md).semantics { heading() },
        )
        LazyRow(contentPadding = PaddingValues(horizontal = Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            items(products, key = { it.id }, contentType = { "produto" }) { p ->
                ProductCard(p, onClick = { onOpenProduct(p.id, p.storeId) }, modifier = Modifier.width(shelfCardWidth()))
            }
        }
    }
}

/** Barra fixa embaixo (regra: ação principal ancorada embaixo, ao alcance do polegar). */
@Composable
private fun AddBar(product: Product, quantity: Int, onQuantity: (Int) -> Unit, enabled: Boolean, outOfStock: Boolean, onAdd: () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.surfaceContainer, tonalElevation = 0.dp) {
        val bar = Modifier.fillMaxWidth().navigationBarsPadding().padding(Spacing.md)
        val label = if (outOfStock) "Esgotado" else "Adicionar · ${formatMoney(product.priceCents * quantity)}"
        if (isLargeText()) {
            Column(bar, verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                QuantityStepper(value = quantity, onChange = onQuantity)
                PrimaryButton(text = label, onClick = onAdd, enabled = enabled, modifier = Modifier.fillMaxWidth())
            }
        } else {
            Row(bar, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                QuantityStepper(value = quantity, onChange = onQuantity)
                PrimaryButton(text = label, onClick = onAdd, enabled = enabled, modifier = Modifier.weight(1f))
            }
        }
    }
}
