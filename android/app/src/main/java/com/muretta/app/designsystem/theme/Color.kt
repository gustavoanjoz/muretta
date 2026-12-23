package com.muretta.app.designsystem.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance

/**
 * Cores da Muretta no Android (Material Design 3, com a mesma paleta do iOS; ver docs/DESIGN.md).
 *
 * Regra 60-30-10:
 * - 60%: fundo neutro (surface, quase cinza);
 * - 30%: superfícies e texto (surfaceContainer*, onSurface, onSurfaceVariant);
 * - 10%: roxo e amarelo da marca só como acento (botão principal amarelo, seleção roxa).
 * Estados: verde = sucesso, vermelho = erro, roxo = em andamento.
 */
object Brand {
    /** Áreas cheias: 7,9:1 com branco e 5,7:1 com o amarelo. No fundo escuro some: use [Lilac]. */
    val Purple = Color(0xFF6331B7)

    /** Roxo escuro: faixas, e texto sobre o amarelo (10,7:1). */
    val Deep = Color(0xFF351657)

    /** Botão principal e destaque sobre roxo ou preto. Nunca em texto ou ícone sobre fundo claro (1,4:1). */
    val Yellow = Color(0xFFFFD65A)

    /** O roxo da marca em ícones e textos no modo escuro. */
    val Lilac = Color(0xFFC4A8FF)
}

internal val LightColors: ColorScheme = lightColorScheme(
    primary = Brand.Purple,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE9DEFA),
    onPrimaryContainer = Brand.Deep,
    // Ação do aviso (snack bar), que é escuro no tema claro.
    inversePrimary = Brand.Yellow,
    secondary = Color(0xFF625B70),
    onSecondary = Color.White,
    // A barra de navegação do M3 usa secondaryContainer na pílula da aba selecionada.
    secondaryContainer = Color(0xFFE9DEFA),
    onSecondaryContainer = Color(0xFF55279F),
    tertiary = Color(0xFF6F5600),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFFE9A8),
    onTertiaryContainer = Color(0xFF241A00),
    background = Color(0xFFFCFAFE),
    onBackground = Color(0xFF1C1B1F),
    surface = Color(0xFFFCFAFE),
    onSurface = Color(0xFF1C1B1F),
    surfaceVariant = Color(0xFFECE9F0),
    onSurfaceVariant = Color(0xFF49464F),
    surfaceTint = Brand.Purple,
    inverseSurface = Color(0xFF313034),
    inverseOnSurface = Color(0xFFF4F0F6),
    error = Color(0xFFBA1A1A),
    onError = Color.White,
    errorContainer = Color(0xFFFFDAD6),
    onErrorContainer = Color(0xFF93000A),
    outline = Color(0xFF79767F),
    outlineVariant = Color(0xFFCAC7CF),
    scrim = Color.Black,
    surfaceBright = Color(0xFFFCFAFE),
    surfaceDim = Color(0xFFDDDAE1),
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFF7F4FA),
    surfaceContainer = Color(0xFFF2EFF5),
    surfaceContainerHigh = Color(0xFFECE9F0),
    surfaceContainerHighest = Color(0xFFE6E3EA),
)

internal val DarkColors: ColorScheme = darkColorScheme(
    primary = Brand.Lilac,
    onPrimary = Brand.Deep,
    primaryContainer = Color(0xFF4A3672),
    onPrimaryContainer = Color(0xFFE9DEFA),
    inversePrimary = Brand.Purple,
    secondary = Color(0xFFCCC2DC),
    onSecondary = Color(0xFF332D41),
    secondaryContainer = Color(0xFF4A3672),
    onSecondaryContainer = Color(0xFFE9DEFA),
    tertiary = Brand.Yellow,
    onTertiary = Color(0xFF3C2F00),
    tertiaryContainer = Color(0xFF564400),
    onTertiaryContainer = Color(0xFFFFE9A8),
    background = Color(0xFF141218),
    onBackground = Color(0xFFE6E2E9),
    surface = Color(0xFF141218),
    onSurface = Color(0xFFE6E2E9),
    surfaceVariant = Color(0xFF2B2930),
    onSurfaceVariant = Color(0xFFCAC6CF),
    surfaceTint = Brand.Lilac,
    inverseSurface = Color(0xFFE6E2E9),
    inverseOnSurface = Color(0xFF313034),
    error = Color(0xFFFFB4AB),
    onError = Color(0xFF690005),
    errorContainer = Color(0xFF93000A),
    onErrorContainer = Color(0xFFFFDAD6),
    outline = Color(0xFF948F99),
    outlineVariant = Color(0xFF49464F),
    scrim = Color.Black,
    surfaceBright = Color(0xFF3B383E),
    surfaceDim = Color(0xFF141218),
    surfaceContainerLowest = Color(0xFF0F0D13),
    surfaceContainerLow = Color(0xFF1C1A20),
    surfaceContainer = Color(0xFF211F25),
    surfaceContainerHigh = Color(0xFF2B2930),
    surfaceContainerHighest = Color(0xFF36343B),
)

/** Cores do app que o Material 3 não tem (marca e estados). Use `MurettaTheme.colors`. */
@Immutable
data class MurettaColors(
    /** Seleção, foco e ícone de destaque sobre o fundo do tema (roxo no claro, lilás no escuro). */
    val brand: Color,
    /** Áreas cheias da marca, com conteúdo branco ou amarelo (topo da Início, pino do mapa). */
    val brandFill: Color,
    /** Fundo do botão principal (amarelo). O texto em cima é sempre [onBrandButton]. */
    val brandButton: Color,
    val onBrandButton: Color,
    /** Texto da marca sobre o fundo, e estados "em andamento" (contraste ≥ 4,5:1). */
    val brandText: Color,
    /** Roxo escuro: faixas com texto branco comum e texto sobre o amarelo. */
    val brandDeep: Color,
    /** Destaque sobre roxo ou preto. Nunca sobre fundo claro. */
    val brandYellow: Color,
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
    brand = Brand.Purple,
    brandFill = Brand.Purple,
    brandButton = Brand.Yellow,
    onBrandButton = Brand.Deep,
    brandText = Brand.Purple,
    brandDeep = Brand.Deep,
    brandYellow = Brand.Yellow,
    onBrand = Color.White,
    success = Color(0xFF2E7D32),
    successText = Color(0xFF17713A),
    successContainer = Color(0xFFC8E6C9),
    onSuccessContainer = Color(0xFF0D3B12),
    danger = Color(0xFFBA1A1A),
    dangerText = Color(0xFFBA1A1A),
    placeholder = Color(0xFFECE9F0),
)

internal val DarkZeColors = MurettaColors(
    brand = Brand.Lilac,
    brandFill = Brand.Purple,
    brandButton = Brand.Yellow,
    onBrandButton = Brand.Deep,
    brandText = Brand.Lilac,
    brandDeep = Brand.Deep,
    brandYellow = Brand.Yellow,
    onBrand = Color.White,
    success = Color(0xFF81C784),
    successText = Color(0xFFA5D6A7),
    successContainer = Color(0xFF1B4D20),
    onSuccessContainer = Color(0xFFC8E6C9),
    danger = Color(0xFFFFB4AB),
    dangerText = Color(0xFFFFB4AB),
    placeholder = Color(0xFF2B2930),
)

/** Contraste alto: textos secundários quase na cor do texto principal e contornos visíveis. */
internal fun ColorScheme.highContrast(dark: Boolean): ColorScheme = copy(
    primary = if (dark) Color(0xFFE4D6FF) else Color(0xFF45208A),
    onSecondaryContainer = if (dark) Color.White else Brand.Deep,
    onSurfaceVariant = if (dark) Color(0xFFEAE6EE) else Color(0xFF2D2A32),
    outline = if (dark) Color(0xFFD3CEDA) else Color(0xFF49464F),
    outlineVariant = if (dark) Color(0xFF948F99) else Color(0xFF79767F),
)

internal fun MurettaColors.highContrast(dark: Boolean): MurettaColors = copy(
    brand = if (dark) Color(0xFFE4D6FF) else Color(0xFF45208A),
    brandText = if (dark) Color(0xFFE4D6FF) else Color(0xFF45208A),
    onBrandButton = Color(0xFF22093F),
    successText = if (dark) Color(0xFFC8E6C9) else Color(0xFF0D3B12),
    dangerText = if (dark) Color(0xFFFFDAD6) else Color(0xFF8C0009),
)

/** Contraste WCAG entre duas cores opacas (1 a 21). Usado nos testes da paleta. */
internal fun contrastRatio(a: Color, b: Color): Float {
    val (hi, lo) = a.luminance().let { la -> b.luminance().let { lb -> maxOf(la, lb) to minOf(la, lb) } }
    return (hi + 0.05f) / (lo + 0.05f)
}

val LocalZeColors = staticCompositionLocalOf { LightZeColors }

/** "#RRGGBB" da API em Color (cor da loja); null se vier inválida. */
fun parseHexColor(hex: String?): Color? {
    val clean = hex?.trim()?.removePrefix("#") ?: return null
    if (clean.length != 6) return null
    return clean.toLongOrNull(16)?.let { Color(0xFF000000 or it) }
}
