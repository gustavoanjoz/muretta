package com.muretta.app.designsystem.component

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Bricolage
import com.muretta.app.designsystem.theme.contrastRatio
import com.muretta.app.designsystem.theme.parseHexColor

/** Cores sóbrias para loja sem cor na API (sem as cores da marca, que são só acento). As mesmas do iOS. */
private val StorePalette = listOf(
    0xFF2F6B4F, 0xFF1F5F8B, 0xFF8C4A6B, 0xFF9A3B3B, 0xFF3D5A80, 0xFF7A5C2E, 0xFF2E7D7A, 0xFF5B6770,
).map { Color(it) }

/** Cor da loja: a da API ou, sem ela, uma da paleta escolhida pelo nome (sempre a mesma para a mesma loja). */
fun storeColor(name: String, brandColor: String?): Color {
    parseHexColor(brandColor)?.let { return it }
    var hash = 0L
    var i = 0
    while (i < name.length) {
        val code = name.codePointAt(i)
        hash = (hash * 31 + code) and 0x7FFF_FFFF
        i += Character.charCount(code)
    }
    return StorePalette[(hash % StorePalette.size).toInt()]
}

private val InitialsSkip = setOf("de", "da", "do", "das", "dos", "e", "&")

/** "Casa do Construtor" → "CC". */
internal fun storeInitials(name: String): String = name.split(' ')
    .filter { it.isNotBlank() && it.lowercase() !in InitialsSkip }
    .take(2)
    .joinToString("") { it.take(1) }
    .uppercase()

/**
 * Foto da loja. Regra (docs/DESIGN.md): toda loja aparece sempre com imagem.
 * Com foto na API, a foto em círculo; sem foto, carregando ou com falha, um logo desenhado com a
 * cor da loja em degradê e as iniciais. Nunca um círculo cinza.
 */
@Composable
fun StoreAvatar(name: String, brandColor: String?, size: Dp, modifier: Modifier = Modifier, logoUrl: String? = null) {
    var loaded by remember(logoUrl) { mutableStateOf(false) }
    Box(
        modifier
            .size(size)
            .clip(CircleShape)
            .border(0.5.dp, MaterialTheme.colorScheme.outlineVariant, CircleShape)
            .clearAndSetSemantics { },
        contentAlignment = Alignment.Center,
    ) {
        if (!loaded) DrawnLogo(name, brandColor, size)
        if (logoUrl != null) {
            AsyncImage(
                model = logoUrl,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                onSuccess = { loaded = true },
                // Logo com fundo transparente fica sobre branco, não sobre o desenho.
                modifier = Modifier.matchParentSize().then(if (loaded) Modifier.background(Color.White) else Modifier),
            )
        }
    }
}

@Composable
private fun DrawnLogo(name: String, brandColor: String?, size: Dp) {
    val base = remember(name, brandColor) { storeColor(name, brandColor) }
    val content = if (contrastRatio(Color.White, base) >= 3f) Color.White else Color(0xFF1C1B1F)
    val brush = remember(base) {
        Brush.verticalGradient(
            0f to Color.White.copy(alpha = 0.18f).compositeOver(base),
            0.5f to base,
            1f to Color.Black.copy(alpha = 0.12f).compositeOver(base),
        )
    }
    // Letra proporcional ao círculo, que não cresce com a fonte do celular.
    val density = LocalDensity.current
    val big = size >= 44.dp
    Box(Modifier.size(size).background(brush), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            if (big) MurettaIcon(MurettaIcons.Store, contentDescription = null, size = size * 0.3f, tint = content, scales = false)
            val letter = with(density) { (size * if (big) 0.26f else 0.42f).toSp() }
            Text(
                remember(name) { storeInitials(name) },
                color = content,
                fontFamily = Bricolage,
                fontWeight = FontWeight.ExtraBold,
                fontSize = letter,
                lineHeight = letter,
                maxLines = 1,
                softWrap = false,
            )
        }
    }
}
