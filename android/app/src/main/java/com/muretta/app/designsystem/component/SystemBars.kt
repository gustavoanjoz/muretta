package com.muretta.app.designsystem.component

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.view.Window
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import java.util.WeakHashMap

/** Ícones brancos na barra de status enquanto esta tela está aberta (ex.: topo roxo da Início). */
@Composable
fun LightStatusBarIcons() = StatusBarIcons(dark = false)

/** Pedidos das telas abertas, por janela. Vale o último que entrou. */
private val requests = WeakHashMap<Window, MutableList<BarRequest>>()

private class BarRequest(val dark: Boolean)

/**
 * Ícones da barra de status escuros ou claros conforme o que a tela desenha atrás dela.
 * null = padrão do tema.
 *
 * Na troca de telas a que sai só é descartada depois que a nova já entrou. Por isso a saída retira
 * o pedido da lista e reaplica o que sobrou, em vez de voltar direto para o padrão do tema.
 */
@Composable
fun StatusBarIcons(dark: Boolean?) {
    val view = LocalView.current
    val themeIsLight = MaterialTheme.colorScheme.surface.luminance() > 0.5f
    if (view.isInEditMode) return
    DisposableEffect(view, themeIsLight, dark) {
        val window = view.context.findActivity()?.window
        val request = dark?.let(::BarRequest)
        fun apply() {
            if (window == null) return
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars =
                requests[window]?.lastOrNull()?.dark ?: themeIsLight
        }
        if (window != null && request != null) requests.getOrPut(window) { mutableListOf() }.add(request)
        apply()
        onDispose {
            if (window != null && request != null) requests[window]?.remove(request)
            apply()
        }
    }
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
