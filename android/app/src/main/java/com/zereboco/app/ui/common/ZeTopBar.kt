package com.zereboco.app.ui.common

import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.TopAppBarScrollBehavior
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.style.TextOverflow
import com.zereboco.app.designsystem.icon.ZeIcon
import com.zereboco.app.designsystem.icon.ZeIcons

/** Barra de título do M3 (titleLarge, alinhada à esquerda) com Voltar opcional. */
@Composable
fun ZeTopBar(title: String, onBack: (() -> Unit)? = null, scrollBehavior: TopAppBarScrollBehavior? = null) {
    TopAppBar(
        title = { Text(title, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        navigationIcon = {
            if (onBack != null) {
                IconButton(onClick = onBack) { ZeIcon(ZeIcons.Back, contentDescription = "Voltar") }
            }
        },
        scrollBehavior = scrollBehavior,
        colors = TopAppBarDefaults.topAppBarColors(
            containerColor = MaterialTheme.colorScheme.surface,
            scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer,
        ),
    )
}
