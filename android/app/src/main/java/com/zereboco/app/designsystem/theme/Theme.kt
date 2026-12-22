package com.zereboco.app.designsystem.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.unit.dp
import com.zereboco.app.core.data.Appearance

/** Ritmo de 4/8 dp (igual aos apps iOS e RN). */
object Spacing {
    val xs = 4.dp
    val sm = 8.dp
    val md = 16.dp
    val lg = 24.dp
    val xl = 32.dp
}

/** Escala de formas do M3: cartão 12 dp, quadrados de categoria 16 dp, busca e chips em pílula. */
internal val ZeShapes = Shapes(
    extraSmall = RoundedCornerShape(4.dp),
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(12.dp),
    large = RoundedCornerShape(16.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

/** Alvo de toque mínimo do M3. */
val MinTouch = 48.dp

object ZeTheme {
    val colors: ZeColors
        @Composable @ReadOnlyComposable get() = LocalZeColors.current
}

@Composable
fun Appearance.isDark(): Boolean = when (this) {
    Appearance.System -> isSystemInDarkTheme()
    Appearance.Light -> false
    Appearance.Dark -> true
}

/** Tema do app: segue o modo escuro do celular, ou a escolha em Conta > Aparência. */
@Composable
fun ZeRebocoTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val look = rememberAccessibilityLook()
    val zeColors = if (dark) DarkZeColors else LightZeColors
    val scheme = if (dark) DarkColors else LightColors
    CompositionLocalProvider(
        LocalAccessibilityLook provides look,
        LocalZeColors provides if (look.highContrast) zeColors.highContrast(dark) else zeColors,
    ) {
        MaterialTheme(
            colorScheme = if (look.highContrast) scheme.highContrast(dark) else scheme,
            typography = ZeTypography,
            shapes = ZeShapes,
            content = content,
        )
    }
}
