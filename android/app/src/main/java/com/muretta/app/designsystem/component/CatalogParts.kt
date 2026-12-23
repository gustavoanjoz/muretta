package com.muretta.app.designsystem.component

import androidx.compose.ui.platform.LocalDensity
import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.muretta.app.R
import com.muretta.app.core.network.AppError
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Bricolage
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.parseHexColor

/** Título de seção (Bricolage, tamanho titleLarge do M3). */
@Composable
fun SectionTitle(title: String, modifier: Modifier = Modifier) {
    Text(
        text = title,
        style = MaterialTheme.typography.titleLarge,
        modifier = modifier
            .padding(horizontal = Spacing.md)
            .semantics { heading() },
    )
}

/** Ícone 3D da categoria (res/drawable-nodpi/categoria_*.webp); null se for categoria nova. */
@DrawableRes
fun categoryIcon(id: String): Int? = when (id) {
    "ferramentas" -> R.drawable.categoria_ferramentas
    "eletrica" -> R.drawable.categoria_eletrica
    "hidraulica" -> R.drawable.categoria_hidraulica
    "tintas" -> R.drawable.categoria_tintas
    "ferragens" -> R.drawable.categoria_ferragens
    "iluminacao" -> R.drawable.categoria_iluminacao
    "casa" -> R.drawable.categoria_casa
    "utilidades" -> R.drawable.categoria_utilidades
    "jardim" -> R.drawable.categoria_jardim
    else -> null
}

/**
 * Quadrado da categoria com o ícone 3D vazando só pelo topo (regra do layout da Início).
 * Categoria sem ícone (nova no servidor) mostra a inicial.
 */
@Composable
fun CategoryTile(categoryId: String, name: String, size: Dp, modifier: Modifier = Modifier) {
    val icon = categoryIcon(categoryId)
    Box(modifier.size(size), contentAlignment = Alignment.BottomCenter) {
        Box(
            Modifier
                .size(size)
                .background(MaterialTheme.colorScheme.surfaceContainerHigh, MaterialTheme.shapes.large),
        )
        if (icon != null) {
            // 115% do quadrado, alinhado embaixo: o excedente sai só por cima.
            Image(
                painter = painterResource(icon),
                contentDescription = null,
                modifier = Modifier
                    .size(size * 1.12f)
                    .padding(bottom = size * 0.04f),
            )
        } else {
            Text(
                name.take(1).uppercase(),
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.align(Alignment.Center),
            )
        }
    }
}

/** Avatar da loja: inicial em branco sobre a cor da marca dela (ou neutro). */
@Composable
fun StoreAvatar(name: String, brandColor: String?, size: Dp, modifier: Modifier = Modifier) {
    val bg = parseHexColor(brandColor) ?: MaterialTheme.colorScheme.surfaceContainerHighest
    val fg = if (bg.luminance() > 0.5f) Color(0xFF1E1B1A) else Color.White
    Box(modifier.size(size).background(bg, CircleShape), contentAlignment = Alignment.Center) {
        Text(
            name.trim().take(1).uppercase(),
            color = fg,
            fontFamily = Bricolage,
            fontWeight = FontWeight.ExtraBold,
            // Proporcional ao círculo, que não cresce com a fonte do celular.
            fontSize = with(LocalDensity.current) { (size * 0.46f).toSp() },
        )
    }
}

/** Selo pequeno (ex.: "Fechada", "Frete grátis"). */
@Composable
fun Badge(text: String, container: Color, content: Color, modifier: Modifier = Modifier, @DrawableRes icon: Int? = null) {
    Row(
        modifier
            .background(container, CircleShape)
            .padding(horizontal = Spacing.sm, vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        if (icon != null) MurettaIcon(icon, contentDescription = null, size = 14.dp, tint = content)
        Text(text, style = MaterialTheme.typography.labelMedium, color = content)
    }
}

/** Fim de lista paginada: carregando mais, erro com "Tentar de novo" ou nada. */
@Composable
fun PagingFooter(loading: Boolean, error: AppError?, onRetry: () -> Unit, modifier: Modifier = Modifier) {
    Box(
        modifier
            .fillMaxWidth()
            .padding(Spacing.md),
        contentAlignment = Alignment.Center,
    ) {
        when {
            loading -> CircularProgressIndicator(
                modifier = Modifier.size(28.dp),
                strokeWidth = 3.dp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            error != null -> Row(verticalAlignment = Alignment.CenterVertically) {
                MurettaIcon(
                    if (error.isConnectivity) MurettaIcons.WifiSlash else MurettaIcons.Warning,
                    contentDescription = null,
                    size = 18.dp,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.width(Spacing.sm))
                Text(
                    if (error.isConnectivity) "Sem conexão para carregar mais." else "Não deu para carregar mais.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                MurettaTextButton("Tentar de novo", onClick = onRetry)
            }
        }
    }
}
