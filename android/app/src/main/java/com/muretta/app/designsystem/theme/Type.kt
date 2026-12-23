package com.muretta.app.designsystem.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.muretta.app.R

/** Inter: texto normal (padrão). */
val Inter = FontFamily(
    Font(R.font.inter_regular, FontWeight.Normal),
    Font(R.font.inter_medium, FontWeight.Medium),
    Font(R.font.inter_semibold, FontWeight.SemiBold),
    Font(R.font.inter_bold, FontWeight.Bold),
)

/** Bricolage Grotesque: marca, títulos e destaques. */
val Bricolage = FontFamily(
    Font(R.font.bricolage_semibold, FontWeight.SemiBold),
    Font(R.font.bricolage_bold, FontWeight.Bold),
    Font(R.font.bricolage_extrabold, FontWeight.ExtraBold),
)

private fun brand(size: Int, line: Int, weight: FontWeight = FontWeight.Bold, tracking: Double = -0.01) =
    TextStyle(fontFamily = Bricolage, fontWeight = weight, fontSize = size.sp, lineHeight = line.sp, letterSpacing = tracking.em)

private fun inter(size: Int, line: Int, weight: FontWeight = FontWeight.Normal, tracking: Double = 0.0) =
    TextStyle(fontFamily = Inter, fontWeight = weight, fontSize = size.sp, lineHeight = line.sp, letterSpacing = tracking.em)

/** Escala tipográfica do M3 com as fontes da marca (tamanhos e entrelinhas do M3). */
internal val MurettaTypography = Typography(
    displayLarge = brand(57, 64, FontWeight.ExtraBold, -0.02),
    displayMedium = brand(45, 52, FontWeight.ExtraBold, -0.02),
    displaySmall = brand(36, 44, FontWeight.ExtraBold, -0.02),
    headlineLarge = brand(32, 40),
    headlineMedium = brand(28, 36),
    headlineSmall = brand(24, 32),
    titleLarge = brand(22, 28),
    titleMedium = inter(16, 24, FontWeight.SemiBold),
    titleSmall = inter(14, 20, FontWeight.SemiBold),
    bodyLarge = inter(16, 24),
    bodyMedium = inter(14, 20),
    bodySmall = inter(12, 16),
    labelLarge = inter(14, 20, FontWeight.SemiBold),
    labelMedium = inter(12, 16, FontWeight.Medium),
    labelSmall = inter(11, 16, FontWeight.Medium),
)
