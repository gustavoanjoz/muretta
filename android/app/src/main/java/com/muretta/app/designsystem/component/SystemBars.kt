package com.muretta.app.designsystem.component

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

/** Ícones brancos na barra de status enquanto esta tela está aberta (ex.: topo roxo da Início). */
@Composable
fun LightStatusBarIcons() = StatusBarIcons(dark = false)

/**
 * Ícones da barra de status escuros ou claros conforme o que a tela desenha atrás dela.
 * null = padrão do tema. Ao sair da tela, volta ao padrão.
 */
@Composable
fun StatusBarIcons(dark: Boolean?) {
    val view = LocalView.current
    val themeIsLight = MaterialTheme.colorScheme.surface.luminance() > 0.5f
    if (view.isInEditMode) return
    DisposableEffect(view, themeIsLight, dark) {
        val window = view.context.findActivity()?.window
        val controller = window?.let { WindowCompat.getInsetsController(it, view) }
        controller?.isAppearanceLightStatusBars = dark ?: themeIsLight
        onDispose { controller?.isAppearanceLightStatusBars = themeIsLight }
    }
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
