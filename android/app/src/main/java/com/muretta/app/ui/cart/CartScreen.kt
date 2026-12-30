package com.muretta.app.ui.cart

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.muretta.app.designsystem.theme.isLargeText
import com.muretta.app.core.model.Cart
import com.muretta.app.core.model.CartItem
import com.muretta.app.core.model.CartStore
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.component.QuantityStepper
import com.muretta.app.designsystem.component.RemoteImage
import com.muretta.app.designsystem.component.StoreAvatar
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.ui.common.EmptyTab

/**
 * Carrinho (uma loja por vez): itens com quantidade (lixeira no 1), barra de frete grátis,
 * pedido mínimo, resumo e "Finalizar pedido" ancorado embaixo. Fica salvo no aparelho.
 */
@Composable
fun CartScreen(
    contentPadding: PaddingValues,
    onBrowse: () -> Unit,
    onOpenStore: (String) -> Unit,
    onOpenProduct: (productId: String, storeId: String) -> Unit,
    onCheckout: () -> Unit,
    viewModel: CartViewModel = hiltViewModel(),
) {
    val cart by viewModel.cart.collectAsStateWithLifecycle()
    val logoUrl by viewModel.storeLogo.collectAsStateWithLifecycle()
    val current = cart ?: return // lendo o banco (instantâneo)
    if (current.isEmpty || current.store == null) {
        EmptyTab(
            title = "Carrinho",
            icon = MurettaIcons.Cart,
            heading = "Seu carrinho está vazio",
            message = "Escolha uma loja perto de você e adicione o que falta para a sua obra.",
            contentPadding = contentPadding,
            actionLabel = "Ver lojas",
            onAction = onBrowse,
        )
        return
    }
    var confirmClear by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Carrinho", style = MaterialTheme.typography.titleLarge) },
                actions = { TextButton(onClick = { confirmClear = true }) { Text("Limpar", color = MurettaTheme.colors.brandText) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface),
            )
        },
        bottomBar = {
            CheckoutBar(
                cart = current,
                modifier = Modifier.padding(bottom = contentPadding.calculateBottomPadding()),
                onCheckout = onCheckout,
            )
        },
    ) { padding ->
        LazyColumn(
            Modifier.fillMaxSize(),
            contentPadding = PaddingValues(top = padding.calculateTopPadding(), bottom = padding.calculateBottomPadding() + Spacing.md),
        ) {
            item(key = "loja") { StoreHeader(current.store, logoUrl, onClick = { onOpenStore(current.store.id) }) }
            item(key = "frete") { DeliveryProgress(current) }
            items(current.items, key = { it.productId }, contentType = { "item" }) { item ->
                CartRow(
                    item,
                    onQuantity = { viewModel.setQuantity(item.productId, it) },
                    onOpen = { onOpenProduct(item.productId, item.storeId) },
                )
                HorizontalDivider(Modifier.padding(start = 96.dp), color = MaterialTheme.colorScheme.outlineVariant)
            }
            item(key = "resumo") { Summary(current) }
        }
    }

    if (confirmClear) {
        AlertDialog(
            onDismissRequest = { confirmClear = false },
            title = { Text("Limpar o carrinho?") },
            text = { Text("Todos os itens de ${current.store.name} saem do carrinho.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmClear = false
                    viewModel.clear()
                }) { Text("Limpar", color = MurettaTheme.colors.dangerText) }
            },
            dismissButton = { TextButton(onClick = { confirmClear = false }) { Text("Cancelar", color = MurettaTheme.colors.brandText) } },
        )
    }
}

@Composable
private fun StoreHeader(store: CartStore, logoUrl: String?, onClick: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .clearAndSetSemantics {
                contentDescription = "Pedido de ${store.name}, entrega em ${store.etaMinutes} minutos. Ver a loja"
                role = Role.Button
            }
            .padding(horizontal = Spacing.md, vertical = Spacing.sm),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        StoreAvatar(store.name, store.brandColor, size = 44.dp, logoUrl = logoUrl)
        Column(Modifier.weight(1f)) {
            Text(store.name, style = MaterialTheme.typography.titleMedium, maxLines = if (isLargeText()) 2 else 1, overflow = TextOverflow.Ellipsis)
            Text(
                if (store.isOpen) "Entrega em ${store.etaMinutes} min" else "Loja fechada agora",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        MurettaIcon(MurettaIcons.CaretRight, contentDescription = null, size = 18.dp, tint = MaterialTheme.colorScheme.outline)
    }
}

/** "Faltam R$ 12,00 para o frete grátis" com barra; verde quando atinge. */
@Composable
private fun DeliveryProgress(cart: Cart) {
    val free = cart.store?.freeDeliveryOverCents ?: return
    val missing = cart.missingForFreeDeliveryCents
    Surface(
        Modifier.fillMaxWidth().padding(horizontal = Spacing.md, vertical = Spacing.sm),
        shape = CardShape,
        color = if (missing == null) MurettaTheme.colors.successContainer else MaterialTheme.colorScheme.surfaceContainer,
    ) {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                MurettaIcon(
                    if (missing == null) MurettaIcons.CheckFill else MurettaIcons.Package,
                    contentDescription = null,
                    size = 20.dp,
                    tint = if (missing == null) MurettaTheme.colors.onSuccessContainer else MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text(
                    if (missing == null) "Frete grátis neste pedido" else "Faltam ${formatMoney(missing)} para o frete grátis",
                    style = MaterialTheme.typography.labelLarge,
                    color = if (missing == null) MurettaTheme.colors.onSuccessContainer else MaterialTheme.colorScheme.onSurface,
                )
            }
            if (missing != null) {
                LinearProgressIndicator(
                    progress = { (cart.subtotalCents.toFloat() / free).coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxWidth().height(6.dp),
                    color = MurettaTheme.colors.success,
                    trackColor = MaterialTheme.colorScheme.surfaceContainerHighest,
                    strokeCap = StrokeCap.Round,
                    drawStopIndicator = {},
                )
            }
        }
    }
}

@Composable
private fun CartRow(item: CartItem, onQuantity: (Int) -> Unit, onOpen: () -> Unit) {
    val large = isLargeText()
    Row(
        Modifier.fillMaxWidth().padding(horizontal = Spacing.md, vertical = Spacing.sm),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        RemoteImage(
            url = item.imageUrl,
            contentDescription = null,
            background = Color.White,
            modifier = Modifier
                .size(64.dp)
                .clip(MaterialTheme.shapes.small)
                .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), MaterialTheme.shapes.small)
                .clickable(onClick = onOpen),
        )
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(item.name, style = MaterialTheme.typography.bodyMedium, maxLines = if (large) 5 else 2, overflow = TextOverflow.Ellipsis)
            Text(
                "${formatMoney(item.priceCents)} por ${item.unit}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(formatMoney(item.totalCents), style = MaterialTheme.typography.titleSmall)
            // Fonte grande: quantidade embaixo, para o nome do produto usar a largura toda.
            if (large) QuantityStepper(value = item.quantity, onChange = onQuantity, trashAtOne = true)
        }
        if (!large) QuantityStepper(value = item.quantity, onChange = onQuantity, trashAtOne = true)
    }
}

@Composable
private fun Summary(cart: Cart) {
    Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        SummaryLine("Produtos (${cart.count})", formatMoney(cart.subtotalCents))
        SummaryLine(
            "Entrega (estimada)",
            if (cart.deliveryFeeCents == 0) "Grátis" else formatMoney(cart.deliveryFeeCents),
            valueColor = if (cart.deliveryFeeCents == 0) MurettaTheme.colors.successText else MaterialTheme.colorScheme.onSurface,
        )
        HorizontalDivider(Modifier.padding(vertical = Spacing.xs), color = MaterialTheme.colorScheme.outlineVariant)
        SummaryLine("Total", formatMoney(cart.totalCents), strong = true)
        Text(
            "Pagamento na entrega, por Pix, cartão ou dinheiro. A taxa final aparece antes de confirmar.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = Spacing.xs),
        )
    }
}

@Composable
private fun SummaryLine(label: String, value: String, strong: Boolean = false, valueColor: Color = Color.Unspecified) {
    val style = if (strong) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium
    Row(Modifier.fillMaxWidth()) {
        Text(label, style = style, modifier = Modifier.weight(1f))
        Text(value, style = style, color = valueColor)
    }
}

@Composable
private fun CheckoutBar(cart: Cart, modifier: Modifier, onCheckout: () -> Unit) {
    val missingMin = cart.missingForMinOrderCents
    val closed = cart.store?.isOpen == false
    Surface(modifier, color = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.fillMaxWidth().padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            when {
                closed -> Hint("A loja está fechada agora. O carrinho fica salvo para depois.")
                missingMin != null -> Hint("Faltam ${formatMoney(missingMin)} para o pedido mínimo da loja.")
            }
            PrimaryButton(
                text = "Finalizar pedido · ${formatMoney(cart.totalCents)}",
                onClick = onCheckout,
                enabled = missingMin == null && !closed,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun Hint(text: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        MurettaIcon(MurettaIcons.Info, contentDescription = null, size = 16.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        Box(Modifier.weight(1f)) {
            Text(text, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
