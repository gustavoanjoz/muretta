package com.muretta.app.designsystem.component

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.muretta.app.core.network.Connectivity
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing

/**
 * Faixa discreta (cinza, não vermelha: não é culpa da pessoa) quando o celular está sem
 * internet ou com conexão fraca. O app continua usável com o que já foi baixado.
 */
@Composable
fun ConnectivityBanner(connectivity: Connectivity, modifier: Modifier = Modifier) {
    val text = when {
        !connectivity.isOnline -> "Sem internet. Mostrando o que já foi carregado."
        connectivity.isSlow -> "Conexão lenta. Carregando o essencial primeiro."
        else -> null
    }
    AnimatedVisibility(visible = text != null, enter = expandVertically(), exit = shrinkVertically(), modifier = modifier) {
        Surface(color = MaterialTheme.colorScheme.inverseSurface, contentColor = MaterialTheme.colorScheme.inverseOnSurface) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = Spacing.md, vertical = Spacing.sm)
                    .semantics { liveRegion = LiveRegionMode.Polite },
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                MurettaIcon(
                    if (!connectivity.isOnline) MurettaIcons.WifiSlash else MurettaIcons.SignalLow,
                    contentDescription = null,
                    size = 18.dp,
                )
                Text(text.orEmpty(), style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}

/**
 * Aviso dentro da lista quando a atualização falhou mas há dados salvos:
 * "Não deu para atualizar. Mostrando dados salvos." + Tentar de novo.
 */
@Composable
fun StaleDataNotice(message: String, onRetry: () -> Unit, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surfaceContainerHigh,
    ) {
        Row(
            modifier = Modifier.padding(start = Spacing.md, end = Spacing.xs, top = Spacing.xs, bottom = Spacing.xs),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            MurettaIcon(MurettaIcons.CloudSlash, contentDescription = null, size = 20.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(
                message,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f),
            )
            MurettaTextButton("Tentar de novo", onClick = onRetry)
        }
    }
}
