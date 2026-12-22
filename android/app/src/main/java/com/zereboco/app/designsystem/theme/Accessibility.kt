package com.zereboco.app.designsystem.theme

import android.app.UiModeManager
import android.content.Context
import android.os.Build
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.lifecycle.compose.LifecycleResumeEffect

/**
 * Ajustes de acessibilidade do celular que o Compose não aplica sozinho. O tamanho da fonte e o
 * "Texto em negrito" já valem para os textos; aqui entram os ícones e as cores.
 */
@Immutable
data class AccessibilityLook(
    /** "Texto em negrito" (Android 12+). */
    val boldText: Boolean = false,
    /** "Texto de alto contraste" ou o contraste de cores no máximo (Android 14+). */
    val highContrast: Boolean = false,
) {
    val heavyIcons: Boolean get() = boldText || highContrast
}

val LocalAccessibilityLook = staticCompositionLocalOf { AccessibilityLook() }

/** Lê os ajustes ao abrir e de novo sempre que a pessoa volta para o app (ex.: das Configurações). */
@Composable
internal fun rememberAccessibilityLook(): AccessibilityLook {
    val context = LocalContext.current
    val configuration = LocalConfiguration.current
    var highContrast by remember(context) { mutableStateOf(context.wantsHighContrast()) }
    LifecycleResumeEffect(context) {
        highContrast = context.wantsHighContrast()
        onPauseOrDispose { }
    }
    val boldText = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
        configuration.fontWeightAdjustment in 1..1000
    return AccessibilityLook(boldText = boldText, highContrast = highContrast)
}

private fun Context.wantsHighContrast(): Boolean {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        val contrast = getSystemService(UiModeManager::class.java)?.contrast ?: 0f
        if (contrast >= 0.5f) return true
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA) {
        return getSystemService(AccessibilityManager::class.java)?.isHighContrastTextEnabled == true
    }
    // Antes do Android 16 não há API pública; a configuração pode ser lida, e se não puder fica desligado.
    return runCatching { Settings.Secure.getInt(contentResolver, "high_text_contrast_enabled", 0) == 1 }.getOrDefault(false)
}

/** Fonte a partir de 1,3x: linhas lado a lado passam a ficar uma embaixo da outra. */
@Composable
@ReadOnlyComposable
fun isLargeText(): Boolean = LocalDensity.current.fontScale >= 1.3f

/** Fonte a partir de 1,6x: grades perdem uma coluna. */
@Composable
@ReadOnlyComposable
fun isHugeText(): Boolean = LocalDensity.current.fontScale >= 1.6f
