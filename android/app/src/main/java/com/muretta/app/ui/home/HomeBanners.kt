package com.muretta.app.ui.home

import android.content.Context
import android.os.PowerManager
import android.provider.Settings
import androidx.annotation.DrawableRes
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.muretta.app.core.model.Category
import com.muretta.app.core.model.Store
import com.muretta.app.core.util.Time
import com.muretta.app.core.util.formatMoney
import com.muretta.app.designsystem.component.categoryIcon
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.CardShape
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.isHugeText
import com.muretta.app.designsystem.theme.isLargeText
import kotlinx.coroutines.delay

/** Um banner do topo da Início. Por enquanto desenhado no app; depois pode vir da API com imagem. */
@Immutable
internal data class HomeBanner(
    val id: String,
    val kicker: String,
    val title: String,
    val subtitle: String,
    val style: Style,
    @DrawableRes val icon: Int? = null,
    /** Leva à categoria ao tocar. */
    val category: Category? = null,
) {
    enum class Style { Ink, Success, Brand }
}

/** Prazo, frete e uma categoria em destaque (os mesmos do iOS). Sem loja carregada, um banner geral no lugar dos dois primeiros. */
internal fun homeBanners(store: Store?, categories: List<Category>, now: Long): List<HomeBanner> = buildList {
    if (store == null) {
        add(
            HomeBanner(
                "geral", "Muretta", "O material que falta, em minutos",
                "Lojas do seu bairro entregam na sua casa ou na obra.", HomeBanner.Style.Ink, MurettaIcons.LightningFill,
            ),
        )
    } else {
        add(
            HomeBanner(
                "prazo", "Entrega em", "${store.etaMinutes} min",
                "Pedindo agora, chega até ${Time.clock(now + store.etaMinutes * 60_000L)}",
                HomeBanner.Style.Ink, MurettaIcons.LightningFill,
            ),
        )
        val free = store.freeDeliveryOverCents
        add(
            if (free != null) {
                HomeBanner(
                    "frete", "Frete grátis", "Acima de ${formatMoney(free)}",
                    "Juntou o material da obra? A entrega é por nossa conta.", HomeBanner.Style.Success, MurettaIcons.PackageFill,
                )
            } else {
                HomeBanner(
                    "frete", store.name,
                    if (store.deliveryFeeCents == 0) "Entrega grátis" else "Entrega ${formatMoney(store.deliveryFeeCents)}",
                    "Pagamento na entrega, por Pix, cartão ou dinheiro.", HomeBanner.Style.Success, MurettaIcons.PackageFill,
                )
            },
        )
    }
    (categories.firstOrNull { it.id == "tintas" } ?: categories.firstOrNull())?.let {
        add(HomeBanner("categoria", "Para a sua obra", it.name, "Tudo o que falta, sem sair do canteiro.", HomeBanner.Style.Brand, category = it))
    }
}

/**
 * Carrossel quase 16:9 com troca a cada 5 s. Não troca sozinho com letra grande (quem lê com calma
 * não perde o banner no meio), com animações desligadas ou na economia de bateria.
 */
@Composable
internal fun HomeBannerCarousel(banners: List<HomeBanner>, onOpenCategory: (Category) -> Unit, modifier: Modifier = Modifier) {
    val pager = rememberPagerState { banners.size }
    val large = isLargeText()
    val context = LocalContext.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(pager.settledPage, banners.size, large) {
        if (large || banners.size < 2) return@LaunchedEffect
        // Só com a tela visível: em segundo plano não gasta bateria.
        lifecycle.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            if (!context.allowsAutoMotion()) return@repeatOnLifecycle
            delay(5_000)
            if (!pager.isScrollInProgress) pager.animateScrollToPage((pager.settledPage + 1) % banners.size)
        }
    }
    val ratio = when {
        isHugeText() -> 1.1f
        large -> 1.5f
        else -> 16f / 8.5f
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(Spacing.sm), horizontalAlignment = Alignment.CenterHorizontally) {
        HorizontalPager(
            state = pager,
            contentPadding = PaddingValues(horizontal = Spacing.md),
            pageSpacing = Spacing.sm,
            key = { banners.getOrNull(it)?.id ?: it },
        ) { page ->
            banners.getOrNull(page)?.let { BannerCard(it, onOpenCategory, Modifier.fillMaxWidth().aspectRatio(ratio)) }
        }
        Row(Modifier.clearAndSetSemantics { }, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            repeat(banners.size) { i ->
                val current = i == pager.currentPage
                val width by animateDpAsState(if (current) 16.dp else 6.dp, label = "ponto")
                Box(
                    Modifier
                        .width(width)
                        .height(6.dp)
                        .background(MaterialTheme.colorScheme.onSurface.copy(alpha = if (current) 1f else 0.35f), CircleShape),
                )
            }
        }
    }
}

private fun Context.allowsAutoMotion(): Boolean {
    val animations = Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
    val saving = getSystemService(PowerManager::class.java)?.isPowerSaveMode == true
    return animations > 0f && !saving
}

@Composable
private fun BannerCard(banner: HomeBanner, onOpenCategory: (Category) -> Unit, modifier: Modifier = Modifier) {
    val colors = MurettaTheme.colors
    val brush = remember(banner.style, colors) {
        Brush.linearGradient(
            when (banner.style) {
                HomeBanner.Style.Ink -> listOf(colors.brandDeep, Color(0xFF1C0A30))
                HomeBanner.Style.Success -> listOf(Color(0xFF147D4A), Color(0xFF0A5433))
                HomeBanner.Style.Brand -> listOf(colors.brandYellow, Color(0xFFFFC43D))
            },
        )
    }
    val content = if (banner.style == HomeBanner.Style.Brand) colors.brandDeep else Color.White
    val large = isLargeText()
    Box(
        modifier
            .clip(CardShape)
            .background(brush)
            .then(if (banner.category != null) Modifier.clickable { onOpenCategory(banner.category) } else Modifier)
            .clearAndSetSemantics {
                contentDescription = "${banner.kicker}: ${banner.title}. ${banner.subtitle}"
                if (banner.category != null) role = Role.Button
            },
    ) {
        // Com letra grande o texto ocupa o banner inteiro: o desenho sai para não ficar por baixo dele.
        if (!large) {
            val picture = banner.category?.let { categoryIcon(it.id) }
            if (picture != null) {
                Image(painterResource(picture), contentDescription = null, modifier = Modifier.align(Alignment.BottomEnd).offset(18.dp, 14.dp).rotate(-12f).size(130.dp))
            } else if (banner.icon != null) {
                MurettaIcon(
                    banner.icon,
                    contentDescription = null,
                    size = 96.dp,
                    tint = if (banner.style == HomeBanner.Style.Ink) colors.brandYellow else Color.White.copy(alpha = 0.25f),
                    scales = false,
                    modifier = Modifier.align(Alignment.BottomEnd).offset(10.dp, 10.dp).rotate(-12f),
                )
            }
        }
        // O banner tem altura fixa: o texto cresce até 1,6x e o título diminui até caber.
        val density = LocalDensity.current
        CompositionLocalProvider(LocalDensity provides Density(density.density, density.fontScale.coerceAtMost(1.6f))) {
            Column(Modifier.fillMaxSize().padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Text(banner.kicker, style = MaterialTheme.typography.titleSmall, color = content, maxLines = 1, overflow = TextOverflow.Ellipsis)
                BasicText(
                    banner.title,
                    style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.ExtraBold, color = content),
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis,
                    autoSize = TextAutoSize.StepBased(minFontSize = 16.sp, maxFontSize = 28.sp, stepSize = 1.sp),
                    modifier = Modifier.weight(1f).fillMaxWidth(if (large) 1f else 0.8f),
                )
                Text(
                    banner.subtitle,
                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                    color = content,
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.fillMaxWidth(if (large) 1f else 0.68f),
                )
            }
        }
    }
}
