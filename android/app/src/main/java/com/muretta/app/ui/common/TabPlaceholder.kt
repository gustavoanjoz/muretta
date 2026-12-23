package com.muretta.app.ui.common

import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.muretta.app.designsystem.component.StatusMessage

/** Aba com título e uma mensagem central (estado vazio). Rola quando a letra está bem grande. */
@Composable
fun EmptyTab(
    title: String,
    @DrawableRes icon: Int,
    heading: String,
    message: String,
    contentPadding: PaddingValues,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Scaffold(topBar = { MurettaTopBar(title) }) { padding ->
        Box(
            Modifier
                .fillMaxSize()
                .padding(top = padding.calculateTopPadding(), bottom = contentPadding.calculateBottomPadding())
                .verticalScroll(rememberScrollState()),
            contentAlignment = Alignment.Center,
        ) {
            StatusMessage(icon = icon, title = heading, message = message, actionLabel = actionLabel, onAction = onAction)
        }
    }
}
