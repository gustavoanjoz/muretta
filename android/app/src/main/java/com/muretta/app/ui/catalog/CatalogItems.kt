package com.muretta.app.ui.catalog

import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import com.muretta.app.designsystem.theme.isHugeText
import com.muretta.app.designsystem.theme.isLargeText
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.muretta.app.core.model.Product
import com.muretta.app.core.model.Store
import com.muretta.app.core.util.formatDistance
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.Badge
import com.muretta.app.designsystem.component.PriceText
import com.muretta.app.designsystem.component.RemoteImage
import com.muretta.app.designsystem.component.SkeletonBox
import com.muretta.app.designsystem.component.StoreAvatar
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.MurettaTheme

/** "Pinheiros · 1,2 km" */
fun Store.placeLine(): String = listOfNotNull(district, distanceKm?.let(::formatDistance)).joinToString(" · ")

/** "35 min · Entrega R$ 6,90" ou "Frete grátis acima de R$ 99,00". */
fun Store.deliveryLine(): String {
    val fee = if (deliveryFeeCents == 0) "Entrega grátis" else "Entrega ${formatMoney(deliveryFeeCents)}"
    return "$etaMinutes min · $fee"
}

/** Linha de loja (Lojas perto de você). Toda a linha é um botão com descrição falada completa. */
@Composable
fun StoreRow(store: Store, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val spoken = buildString {
        append(store.name)
        if (!store.isOpen) append(", fechada")
        else if (!store.deliversHere) append(", não entrega no seu endereço")
        store.placeLine().takeIf { it.isNotEmpty() }?.let { append(", ").append(it) }
        append(", ").append(store.deliveryLine())
    }
    val large = isLargeText()
    val status = when {
        !store.isOpen -> "Fechada"
        !store.deliversHere -> "Longe"
        else -> null
    }
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 72.dp)
            .clickable(onClick = onClick)
            .clearAndSetSemantics {
                contentDescription = spoken
                role = Role.Button
            }
            .padding(horizontal = Spacing.md, vertical = Spacing.sm),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        StoreAvatar(store.name, store.brandColor, size = 48.dp, logoUrl = store.logoUrl)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(store.name, style = MaterialTheme.typography.titleMedium, maxLines = if (large) 3 else 1, overflow = TextOverflow.Ellipsis)
            val place = store.placeLine()
            if (place.isNotEmpty()) {
                Text(place, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = if (large) 2 else 1)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                MurettaIcon(MurettaIcons.Clock, contentDescription = null, size = 14.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(
                    store.deliveryLine(),
                    style = MaterialTheme.typography.bodySmall,
                    color = if (store.deliveryFeeCents == 0) MurettaTheme.colors.successText else MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = if (large) 2 else 1,
                )
            }
            // Fonte grande: o selo desce, para o nome da loja usar a largura toda.
            if (large) status?.let { StoreBadge(it) }
        }
        when {
            status != null && large -> Unit
            status != null -> StoreBadge(status)
            else -> MurettaIcon(MurettaIcons.CaretRight, contentDescription = null, size = 18.dp, tint = MaterialTheme.colorScheme.outline)
        }
    }
}

@Composable
private fun StoreBadge(text: String) =
    Badge(text, MaterialTheme.colorScheme.surfaceContainerHighest, MaterialTheme.colorScheme.onSurfaceVariant)

@Composable
fun StoreRowSkeleton(modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().padding(horizontal = Spacing.md, vertical = Spacing.sm),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        SkeletonBox(Modifier.size(48.dp), MaterialTheme.shapes.extraLarge)
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            SkeletonBox(Modifier.width(160.dp).height(14.dp))
            SkeletonBox(Modifier.width(110.dp).height(12.dp))
            SkeletonBox(Modifier.width(140.dp).height(12.dp))
        }
    }
}

/** Largura do cartão nas vitrines horizontais: alarga com a fonte, até caber um cartão e um pedaço do próximo. */
@Composable
fun shelfCardWidth(): Dp = 148.dp * LocalDensity.current.fontScale.coerceIn(1f, 1.6f)

/** Colunas das grades de produto: 2 no celular comum, 1 com fonte muito grande. */
@Composable
fun productGridCells(): GridCells = GridCells.Adaptive(minSize = if (isHugeText()) 260.dp else 150.dp)

/**
 * Cartão de produto da vitrine: foto em fundo branco com borda cinza fina, nome em até
 * 2 linhas, preço com R$ e centavos menores, unidade e loja que vende. Altura fixa para a grade não "pular".
 */
@Composable
fun ProductCard(
    product: Product,
    onClick: (() -> Unit)?,
    modifier: Modifier = Modifier,
    /** Nas vitrines com várias lojas: foto e nome da loja abaixo do preço. */
    store: Store? = null,
) {
    val outOfStock = product.stockQty != null && product.stockQty <= 0
    Column(
        modifier = modifier
            .clip(CardShape)
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .clearAndSetSemantics {
                contentDescription = buildString {
                    append(product.name).append(", ").append(formatMoney(product.priceCents)).append(" por ").append(product.unit)
                    if (outOfStock) append(", esgotado")
                }
                if (onClick != null) role = Role.Button
            }
            .padding(Spacing.sm),
        verticalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        RemoteImage(
            url = product.imageUrl,
            contentDescription = null,
            background = Color.White,
            modifier = Modifier
                .fillMaxWidth()
                // Fonte muito grande: foto mais baixa, para nome e preço aparecerem juntos na tela.
                .aspectRatio(if (isHugeText()) 1.6f else 1f)
                .clip(MaterialTheme.shapes.medium)
                .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), MaterialTheme.shapes.medium),
        )
        Spacer(Modifier.height(2.dp))
        Text(
            product.name,
            style = MaterialTheme.typography.bodyMedium,
            maxLines = if (isLargeText()) 4 else 2,
            // Reserva as linhas só onde há cartões lado a lado; com uma coluna sobraria um vão.
            minLines = if (isHugeText() && store == null) 1 else if (isLargeText()) 4 else 2,
            overflow = TextOverflow.Ellipsis,
        )
        PriceText(product.priceCents, style = MaterialTheme.typography.titleLarge)
        Text(
            if (outOfStock) "Esgotado" else "por ${product.unit}",
            style = MaterialTheme.typography.labelMedium,
            color = if (outOfStock) MurettaTheme.colors.dangerText else MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
        )
        if (store != null) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                StoreAvatar(store.name, store.brandColor, size = 18.dp, logoUrl = store.logoUrl)
                Text(
                    store.name,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@Composable
fun ProductCardSkeleton(modifier: Modifier = Modifier) {
    Column(modifier.padding(Spacing.sm), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
        SkeletonBox(Modifier.fillMaxWidth().aspectRatio(1f), MaterialTheme.shapes.medium)
        Spacer(Modifier.height(2.dp))
        SkeletonBox(Modifier.fillMaxWidth().height(14.dp))
        SkeletonBox(Modifier.width(90.dp).height(14.dp))
        SkeletonBox(Modifier.width(72.dp).height(22.dp))
    }
}
