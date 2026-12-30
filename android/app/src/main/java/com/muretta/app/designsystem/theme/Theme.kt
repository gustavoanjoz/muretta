package com.muretta.app.designsystem.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.unit.dp
import com.muretta.app.core.data.Appearance

/** Ritmo de 4/8 dp (igual aos apps iOS e RN). */
object Spacing {
    val xs = 4.dp
    val sm = 8.dp
    val md = 16.dp
    val lg = 24.dp
    val xl = 32.dp
}

/** Formas: campo 12 dp, quadrado de categoria 16 dp e cartão 20 dp (como no iOS), busca e chips em pílula. */
internal val MurettaShapes = Shapes(
    extraSmall = RoundedCornerShape(4.dp),
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(12.dp),
    large = RoundedCornerShape(16.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

/** Cartões: cantos de 20 dp, como no iOS. */
val CardShape = RoundedCornerShape(20.dp)

/** Alvo de toque mínimo do M3. */
val MinTouch = 48.dp

object MurettaTheme {
    val colors: MurettaColors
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
fun MurettaTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val look = rememberAccessibilityLook()
    val murettaColors = if (dark) DarkZeColors else LightZeColors
    val scheme = if (dark) DarkColors else LightColors
    CompositionLocalProvider(
        LocalAccessibilityLook provides look,
        LocalZeColors provides if (look.highContrast) murettaColors.highContrast(dark) else murettaColors,
    ) {
        MaterialTheme(
            colorScheme = if (look.highContrast) scheme.highContrast(dark) else scheme,
            typography = MurettaTypography,
            shapes = MurettaShapes,
            content = content,
        )
    }
}
