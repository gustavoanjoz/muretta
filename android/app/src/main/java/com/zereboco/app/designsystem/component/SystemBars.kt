package com.zereboco.app.designsystem.component

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

/**
 * Ícones brancos na barra de status enquanto esta tela está aberta (ex.: topo laranja da Início).
 * Ao sair, volta ao padrão do tema.
 */
@Composable
fun LightStatusBarIcons() {
    val view = LocalView.current
    val themeIsLight = MaterialTheme.colorScheme.surface.luminance() > 0.5f
    if (view.isInEditMode) return
    DisposableEffect(view, themeIsLight) {
        val window = view.context.findActivity()?.window
        val controller = window?.let { WindowCompat.getInsetsController(it, view) }
        controller?.isAppearanceLightStatusBars = false
        onDispose { controller?.isAppearanceLightStatusBars = themeIsLight }
    }
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
