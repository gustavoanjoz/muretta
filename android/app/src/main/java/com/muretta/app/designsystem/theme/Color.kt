package com.muretta.app.designsystem.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Cores da Muretta no Android (Material Design 3 comum, pedido do Gustavo; ver docs/DESIGN.md).
 *
 * Regra 60-30-10, estilo Revolut em laranja:
 * - 60%: fundo neutro (surface do esquema "Neutral" com a semente #FF4500, quase cinza);
 * - 30%: superfícies e texto (surfaceContainer*, onSurface, onSurfaceVariant);
 * - 10%: laranja da marca só como acento (botão principal, seleção, um ícone de destaque).
 * Estados: verde = sucesso, vermelho = erro, laranja = em andamento.
 * Os mesmos valores do app React Native (mobile/src/theme/colors.ts).
 */
object Brand {
    val Orange = Color(0xFFFF4500)
    val Deep = Color(0xFFAD2C00)

    /** Fundo de botão e selo com texto branco: 4,9:1 (o #FF4500 fica em 3,4:1). */
    val Button = Color(0xFFD13800)
}

internal val LightColors: ColorScheme = lightColorScheme(
    primary = Brand.Orange,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFFFDBD1),
    onPrimaryContainer = Color(0xFF723523),
    inversePrimary = Color(0xFFFFB5A0),
    secondary = Color(0xFF77574E),
    onSecondary = Color.White,
    // A barra de navegação do M3 usa secondaryContainer na pílula da aba selecionada.
    secondaryContainer = Color(0xFFFFDBD1),
    onSecondaryContainer = Color(0xFF723523),
    tertiary = Color(0xFF6C5D2F),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFF5E1A7),
    onTertiaryContainer = Color(0xFF231B00),
    background = Color(0xFFFFF8F6),
    onBackground = Color(0xFF1E1B1A),
    surface = Color(0xFFFFF8F6),
    onSurface = Color(0xFF1E1B1A),
    surfaceVariant = Color(0xFFEFE6E4),
    onSurfaceVariant = Color(0xFF4A4645),
    surfaceTint = Color(0xFFFF4500),
    inverseSurface = Color(0xFF33302F),
    inverseOnSurface = Color(0xFFF6EFED),
    error = Color(0xFFBA1A1A),
    onError = Color.White,
    errorContainer = Color(0xFFFFDAD6),
    onErrorContainer = Color(0xFF93000A),
    outline = Color(0xFF7C7674),
    outlineVariant = Color(0xFFCCC5C3),
    scrim = Color.Black,
    surfaceBright = Color(0xFFFFF8F6),
    surfaceDim = Color(0xFFE1D8D6),
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFFAF2F0),
    surfaceContainer = Color(0xFFF4ECEA),
    surfaceContainerHigh = Color(0xFFEFE6E4),
    surfaceContainerHighest = Color(0xFFE9E1DF),
)

internal val DarkColors: ColorScheme = darkColorScheme(
    primary = Brand.Orange,
    onPrimary = Color.White,
    primaryContainer = Color(0xFF723523),
    onPrimaryContainer = Color(0xFFFFDBD1),
    inversePrimary = Color(0xFFAD2C00),
    secondary = Color(0xFFE7BDB2),
    onSecondary = Color(0xFF442A22),
    secondaryContainer = Color(0xFF723523),
    onSecondaryContainer = Color(0xFFFFDBD1),
    tertiary = Color(0xFFD8C58D),
    onTertiary = Color(0xFF3B2F05),
    tertiaryContainer = Color(0xFF534619),
    onTertiaryContainer = Color(0xFFF5E1A7),
    background = Color(0xFF161312),
    onBackground = Color(0xFFE9E1DF),
    surface = Color(0xFF161312),
    onSurface = Color(0xFFE9E1DF),
    surfaceVariant = Color(0xFF2D2928),
    onSurfaceVariant = Color(0xFFCCC5C3),
    surfaceTint = Color(0xFFFF4500),
    inverseSurface = Color(0xFFE9E1DF),
    inverseOnSurface = Color(0xFF33302F),
    error = Color(0xFFFFB4AB),
    onError = Color(0xFF690005),
    errorContainer = Color(0xFF93000A),
    onErrorContainer = Color(0xFFFFDAD6),
    outline = Color(0xFF968F8E),
    outlineVariant = Color(0xFF4A4645),
    scrim = Color.Black,
    surfaceBright = Color(0xFF3D3837),
    surfaceDim = Color(0xFF161312),
    surfaceContainerLowest = Color(0xFF110E0D),
    surfaceContainerLow = Color(0xFF1E1B1A),
    surfaceContainer = Color(0xFF221F1E),
    surfaceContainerHigh = Color(0xFF2D2928),
    surfaceContainerHighest = Color(0xFF383433),
)

/** Cores do app que o Material 3 não tem (marca e estados). Use `MurettaTheme.colors`. */
@Immutable
data class MurettaColors(
    /** #FF4500: seleção e ícone de destaque. Não usar atrás de texto. */
    val brand: Color,
    /** Fundo do botão principal e do número na aba (texto branco comum, contraste ≥ 4,5:1). */
    val brandButton: Color,
    /** Texto laranja sobre o fundo (contraste ≥ 4,5:1). */
    val brandText: Color,
    /** Faixas com texto branco comum (contraste ≥ 4,5:1). */
    val brandDeep: Color,
    val onBrand: Color,
    val success: Color,
    val successText: Color,
    val successContainer: Color,
    val onSuccessContainer: Color,
    val danger: Color,
    val dangerText: Color,
    /** Fundo de esqueletos de carregamento e de fotos ainda não baixadas. */
    val placeholder: Color,
)

internal val LightZeColors = MurettaColors(
    brand = Brand.Orange,
    brandButton = Brand.Button,
    brandText = Brand.Deep,
    brandDeep = Brand.Deep,
    onBrand = Color.White,
    success = Color(0xFF2E7D32),
    successText = Color(0xFF1B5E20),
    successContainer = Color(0xFFC8E6C9),
    onSuccessContainer = Color(0xFF0D3B12),
    danger = Color(0xFFBA1A1A),
    dangerText = Color(0xFFBA1A1A),
    placeholder = Color(0xFFEFE6E4),
)

internal val DarkZeColors = MurettaColors(
    brand = Brand.Orange,
    brandButton = Brand.Button,
    brandText = Color(0xFFFFB5A0),
    brandDeep = Brand.Deep,
    onBrand = Color.White,
    success = Color(0xFF81C784),
    successText = Color(0xFFA5D6A7),
    successContainer = Color(0xFF1B4D20),
    onSuccessContainer = Color(0xFFC8E6C9),
    danger = Color(0xFFFFB4AB),
    dangerText = Color(0xFFFFB4AB),
    placeholder = Color(0xFF2D2928),
)

/** Contraste alto: textos secundários quase na cor do texto principal e contornos visíveis. */
internal fun ColorScheme.highContrast(dark: Boolean): ColorScheme = copy(
    onSurfaceVariant = if (dark) Color(0xFFEDE4E2) else Color(0xFF2E2A29),
    outline = if (dark) Color(0xFFD6CDCB) else Color(0xFF4A4645),
    outlineVariant = if (dark) Color(0xFF968F8E) else Color(0xFF7C7674),
)

internal fun MurettaColors.highContrast(dark: Boolean): MurettaColors = copy(
    brand = if (dark) Color(0xFFFFB5A0) else Brand.Deep,
    brandButton = Brand.Deep,
    brandText = if (dark) Color(0xFFFFDBD1) else Color(0xFF7A1F00),
    successText = if (dark) Color(0xFFC8E6C9) else Color(0xFF0D3B12),
    dangerText = if (dark) Color(0xFFFFDAD6) else Color(0xFF8C0009),
)

val LocalZeColors = staticCompositionLocalOf { LightZeColors }

/** "#RRGGBB" da API em Color (cor da loja); null se vier inválida. */
fun parseHexColor(hex: String?): Color? {
    val clean = hex?.trim()?.removePrefix("#") ?: return null
    if (clean.length != 6) return null
    return clean.toLongOrNull(16)?.let { Color(0xFF000000 or it) }
}
