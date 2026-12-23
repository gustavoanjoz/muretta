package com.muretta.app.ui.product

import com.muretta.app.designsystem.theme.isLargeText
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.PriceText
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.QuantityStepper
import com.muretta.app.designsystem.component.RemoteImage
import com.muretta.app.designsystem.component.StatusMessage
import com.muretta.app.designsystem.component.StoreAvatar
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.common.MurettaTopBar

/** Produto: foto, preço, loja que vende e barra fixa embaixo com quantidade e "Adicionar". */
@Composable
fun ProductScreen(
    onBack: () -> Unit,
    onOpenStore: (String) -> Unit,
    onOpenCart: () -> Unit,
    viewModel: ProductViewModel = hiltViewModel(),
) {
    val product by viewModel.product.collectAsStateWithLifecycle()
    val store by viewModel.store.collectAsStateWithLifecycle()
    val inCart by viewModel.inCart.collectAsStateWithLifecycle()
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
    Scaffold(
        topBar = { MurettaTopBar("", onBack = onBack) },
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
        val p = current
        if (p == null) {
            StatusMessage(
                icon = MurettaIcons.Package,
                title = "Produto não encontrado",
                message = "Ele pode ter saído da vitrine. Volte e abra a loja de novo.",
                actionLabel = "Voltar",
                onAction = onBack,
                modifier = Modifier.padding(padding),
            )
            return@Scaffold
        }
        Column(Modifier.fillMaxSize().padding(padding)) {
            Column(
                Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = Spacing.md),
                verticalArrangement = Arrangement.spacedBy(Spacing.md),
            ) {
                RemoteImage(
                    url = p.imageUrl,
                    contentDescription = p.name,
                    background = Color.White,
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 420.dp)
                        .aspectRatio(if (isLargeText()) 1.5f else 1f)
                        .clip(MaterialTheme.shapes.large)
                        .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), MaterialTheme.shapes.large),
                )
                ProductInfo(p, categories.firstOrNull { it.id == p.categoryId }?.name, inCart)
                if (p.description.isNotBlank()) {
                    Text(p.description, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                store?.let { StoreCard(it, onOpen = { onOpenStore(it.id) }) }
                Box(Modifier.padding(bottom = Spacing.md))
            }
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

@Composable
private fun ProductInfo(product: Product, categoryName: String?, inCart: Int) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        if (categoryName != null) {
            Text(categoryName.uppercase(), style = MaterialTheme.typography.labelMedium, color = MurettaTheme.colors.brandText)
        }
        Text(product.name, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
        product.brand?.takeIf { it.isNotBlank() }?.let {
            Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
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
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                MurettaIcon(MurettaIcons.CartFill, contentDescription = null, size = 16.dp, tint = MurettaTheme.colors.brandText)
                Text("$inCart no carrinho", style = MaterialTheme.typography.labelLarge, color = MurettaTheme.colors.brandText)
            }
        }
    }
}

@Composable
private fun StoreCard(store: Store, onOpen: () -> Unit) {
    Surface(shape = MaterialTheme.shapes.medium, color = MaterialTheme.colorScheme.surfaceContainer) {
        Column {
            Row(
                Modifier.fillMaxWidth().padding(Spacing.md),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                MurettaIcon(MurettaIcons.Clock, contentDescription = null, size = 20.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("Entrega", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                Text(
                    if (store.isOpen) "${store.etaMinutes} min" else "Loja fechada agora",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            HorizontalDivider(Modifier.padding(start = Spacing.md), color = MaterialTheme.colorScheme.outlineVariant)
            Row(
                Modifier
                    .fillMaxWidth()
                    .heightIn(min = 56.dp)
                    .clickable(onClick = onOpen)
                    .clearAndSetSemantics {
                        contentDescription = "Vendido por ${store.name}. Ver a loja"
                        role = Role.Button
                    }
                    .padding(horizontal = Spacing.md, vertical = Spacing.sm),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                MurettaIcon(MurettaIcons.Store, contentDescription = null, size = 20.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                if (!isLargeText()) Text("Vendido por", style = MaterialTheme.typography.bodyLarge)
                // O nome da loja ocupa todo o espaço que sobra (antes metade ia para um espaçador e o nome cortava).
                Row(
                    Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.sm, if (isLargeText()) Alignment.Start else Alignment.End),
                ) {
                    StoreAvatar(store.name, store.brandColor, size = 24.dp)
                    Text(store.name, style = MaterialTheme.typography.bodyMedium, maxLines = if (isLargeText()) 3 else 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                }
                MurettaIcon(MurettaIcons.CaretRight, contentDescription = null, size = 16.dp, tint = MaterialTheme.colorScheme.outline)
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
