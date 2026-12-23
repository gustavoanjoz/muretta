package com.muretta.app.designsystem.component

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.windowInsetsTopHeight
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.MinTouch
import com.muretta.app.designsystem.theme.Spacing

/** Altura da [OverlayTopBar] sem a barra de status. */
val OverlayBarHeight = 64.dp

/**
 * Barra sobre uma foto ou capa (produto, loja): só os botões redondos no começo; ganha fundo e o
 * título quando [showsTitle]. Fica fixa, para o "Voltar" nunca sumir com a rolagem.
 */
@Composable
fun OverlayTopBar(title: String, showsTitle: Boolean, onBack: () -> Unit, modifier: Modifier = Modifier, onShare: (() -> Unit)? = null) {
    val alpha by animateFloatAsState(if (showsTitle) 1f else 0f, label = "barra")
    val surface = MaterialTheme.colorScheme.surface
    Row(
        modifier
            .fillMaxWidth()
            .drawBehind { drawRect(surface, alpha = alpha) }
            .statusBarsPadding()
            .heightIn(min = OverlayBarHeight)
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
            // O leitor de tela já lê o nome no conteúdo.
            modifier = Modifier.weight(1f).graphicsLayer { this.alpha = alpha }.clearAndSetSemantics { },
        )
        if (onShare != null) {
            FilledIconButton(onClick = onShare, colors = buttons, modifier = Modifier.size(MinTouch)) {
                MurettaIcon(MurettaIcons.Share, contentDescription = "Compartilhar")
            }
        } else {
            Spacer(Modifier.size(MinTouch)) // mantém o título no centro
        }
    }
}

/** Fundo atrás da barra de status, para o conteúdo rolado não passar por baixo do relógio. */
@Composable
fun StatusBarScrim(visible: Boolean, modifier: Modifier = Modifier) {
    val alpha by animateFloatAsState(if (visible) 1f else 0f, label = "faixa")
    val surface = MaterialTheme.colorScheme.surface
    Spacer(modifier.fillMaxWidth().windowInsetsTopHeight(WindowInsets.statusBars).drawBehind { drawRect(surface, alpha = alpha) })
}
