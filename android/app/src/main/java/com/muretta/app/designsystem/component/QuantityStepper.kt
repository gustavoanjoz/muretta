package com.muretta.app.designsystem.component

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.muretta.app.core.model.Cart
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons

/**
 * Quantidade com − e +, em pílula. Com [trashAtOne], o − vira lixeira na quantidade 1
 * (no carrinho, tirar o item); sem ela, o mínimo é 1.
 */
@Composable
fun QuantityStepper(
    value: Int,
    onChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    trashAtOne: Boolean = false,
    max: Int = Cart.MAX_QUANTITY,
) {
    Row(
        modifier.border(1.dp, MaterialTheme.colorScheme.outlineVariant, CircleShape),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val showTrash = trashAtOne && value <= 1
        IconButton(
            onClick = { onChange(value - 1) },
            enabled = showTrash || value > 1,
        ) {
            MurettaIcon(
                if (showTrash) MurettaIcons.Trash else MurettaIcons.Minus,
                contentDescription = if (showTrash) "Tirar do carrinho" else "Diminuir",
                size = 20.dp,
            )
        }
        Text(
            value.toString(),
            style = MaterialTheme.typography.titleMedium,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .widthIn(min = 28.dp)
                .semantics {
                    contentDescription = "Quantidade $value"
                    liveRegion = LiveRegionMode.Polite
                },
        )
        IconButton(onClick = { onChange(value + 1) }, enabled = value < max) {
            MurettaIcon(MurettaIcons.Plus, contentDescription = "Aumentar", size = 20.dp)
        }
    }
}

/** Botão redondo "+" sobre a foto do produto (adicionar rápido). */
@Composable
fun AddRoundButton(onClick: () -> Unit, contentDescription: String, modifier: Modifier = Modifier) {
    androidx.compose.material3.FilledIconButton(
        onClick = onClick,
        modifier = modifier.size(40.dp),
        colors = androidx.compose.material3.IconButtonDefaults.filledIconButtonColors(
            containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
            contentColor = MaterialTheme.colorScheme.onSurface,
        ),
    ) {
        MurettaIcon(MurettaIcons.Plus, contentDescription = contentDescription, size = 20.dp)
    }
}
