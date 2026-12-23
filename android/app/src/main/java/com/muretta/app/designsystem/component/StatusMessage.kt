package com.muretta.app.designsystem.component

import androidx.annotation.DrawableRes
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.muretta.app.core.network.AppError
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Spacing

/**
 * Mensagem de tela inteira (ou de seção): lista vazia, sem internet, erro do servidor.
 * Sempre diz o que aconteceu e o que fazer, com uma ação quando houver uma.
 */
@Composable
fun StatusMessage(
    @DrawableRes icon: Int,
    title: String,
    message: String,
    modifier: Modifier = Modifier,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    secondaryLabel: String? = null,
    onSecondary: (() -> Unit)? = null,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = Spacing.lg, vertical = Spacing.xl),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            modifier = Modifier
                .size(72.dp)
                .background(MaterialTheme.colorScheme.surfaceContainerHigh, CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            MurettaIcon(icon, contentDescription = null, size = 34.dp, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.height(Spacing.md))
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge,
            textAlign = TextAlign.Center,
            modifier = Modifier.semantics { heading() },
        )
        Spacer(Modifier.height(Spacing.sm))
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier.widthIn(max = 360.dp),
        )
        if (actionLabel != null && onAction != null) {
            Spacer(Modifier.height(Spacing.lg))
            PrimaryButton(text = actionLabel, onClick = onAction, modifier = Modifier.widthIn(min = 200.dp))
        }
        if (secondaryLabel != null && onSecondary != null) {
            Spacer(Modifier.height(Spacing.xs))
            MurettaTextButton(text = secondaryLabel, onClick = onSecondary)
        }
    }
}

/** Mensagem certa para cada erro: sem internet, lenta ou servidor. */
@Composable
fun ErrorMessage(
    error: AppError,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
    title: String? = null,
) {
    when (error) {
        AppError.Offline -> StatusMessage(
            icon = MurettaIcons.WifiSlash,
            title = title ?: "Você está sem internet",
            message = "Confira o Wi-Fi ou os dados móveis. Assim que a conexão voltar, é só tentar de novo.",
            actionLabel = "Tentar de novo",
            onAction = onRetry,
            modifier = modifier,
        )
        AppError.Slow -> StatusMessage(
            icon = MurettaIcons.SignalLow,
            title = title ?: "A conexão está lenta",
            message = "Não deu para carregar a tempo. Se puder, chegue perto do Wi-Fi ou tente de novo.",
            actionLabel = "Tentar de novo",
            onAction = onRetry,
            modifier = modifier,
        )
        else -> StatusMessage(
            icon = MurettaIcons.CloudSlash,
            title = title ?: "Não deu para carregar",
            message = error.message,
            actionLabel = "Tentar de novo",
            onAction = onRetry,
            modifier = modifier,
        )
    }
}
