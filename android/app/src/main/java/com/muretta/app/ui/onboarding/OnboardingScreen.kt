package com.muretta.app.ui.onboarding

import android.provider.Settings
import androidx.annotation.DrawableRes
import androidx.compose.animation.Crossfade
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextGeometricTransform
import androidx.compose.ui.unit.dp
import com.muretta.app.designsystem.component.LightStatusBarIcons
import com.muretta.app.designsystem.component.PrimaryButton
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.Brand
import com.muretta.app.designsystem.theme.Bricolage
import com.muretta.app.designsystem.theme.MinTouch
import com.muretta.app.designsystem.theme.Spacing
import com.muretta.app.designsystem.theme.isLargeText
import kotlinx.coroutines.delay

private class Slide(val title: String, val subtitle: String, @DrawableRes val icon: Int)

private val Slides = listOf(
    Slide("Material de obra na sua porta em minutos", "Do parafuso à tinta, sem sair da obra.", MurettaIcons.TruckFill),
    Slide("Acompanhe a entrega ao vivo", "Você sabe a hora que chega e em que etapa está.", MurettaIcons.CountdownFill),
    Slide("Pague na entrega", "Pix, cartão ou dinheiro, direto com o entregador.", MurettaIcons.QrCodeFill),
)

/**
 * Abertura do primeiro uso, igual à do iOS: frases grandes sobre fundo escuro com brilho roxo,
 * barrinhas de progresso no topo e "Entrar" / "Criar conta" embaixo. Aparece uma vez só.
 */
@Composable
fun OnboardingScreen(onSkip: () -> Unit, onSignIn: () -> Unit, onSignUp: () -> Unit) {
    LightStatusBarIcons()
    val large = isLargeText()
    val context = LocalContext.current
    var page by rememberSaveable { mutableIntStateOf(0) }
    val advance = { page = (page + 1) % Slides.size }

    // Passa sozinho só para quem não pediu outra coisa: com letra grande ou sem animações, troca no toque.
    LaunchedEffect(page, large) {
        val animations = Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f
        if (large || !animations) return@LaunchedEffect
        delay(6_000)
        advance()
    }

    Box(
        Modifier
            .fillMaxSize()
            .background(Color.Black)
            .drawBehind {
                drawRect(Brush.radialGradient(listOf(Brand.Purple.copy(alpha = 0.85f), Color.Transparent), Offset(size.width, size.height), size.height * 0.62f))
                drawRect(Brush.radialGradient(listOf(Brand.Purple.copy(alpha = 0.35f), Color.Transparent), Offset.Zero, size.height * 0.45f))
            }
            .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null, onClickLabel = "Próxima frase", onClick = advance),
    ) {
        Column(Modifier.fillMaxSize().systemBarsPadding().padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            Row(Modifier.fillMaxWidth().clearAndSetSemantics { }, horizontalArrangement = Arrangement.spacedBy(Spacing.xs)) {
                Slides.indices.forEach { i ->
                    Box(Modifier.weight(1f).height(3.dp).background(Color.White.copy(alpha = if (i <= page) 0.9f else 0.25f), CircleShape))
                }
            }
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                // Logo: Bricolage ExtraBold inclinada 8° (a fonte não tem itálico).
                Text(
                    "Muretta",
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontWeight = FontWeight.ExtraBold,
                        textGeometricTransform = TextGeometricTransform(skewX = -0.1405f),
                    ),
                    color = Color.White,
                    modifier = Modifier.weight(1f),
                )
                TextButton(onClick = onSkip, modifier = Modifier.heightIn(min = MinTouch), colors = ButtonDefaults.textButtonColors(contentColor = Color.White)) {
                    Text("Agora não", style = MaterialTheme.typography.labelLarge)
                }
            }
            Crossfade(page, Modifier.weight(1f).fillMaxWidth(), label = "frase") { current -> SlideContent(Slides[current], showArt = !large) }
            Actions(stacked = large, onSignIn = onSignIn, onSignUp = onSignUp)
        }
    }
}

@Composable
private fun SlideContent(slide: Slide, showArt: Boolean) {
    // Letra enorme: a frase rola em vez de cortar.
    Column(Modifier.fillMaxSize().then(if (showArt) Modifier else Modifier.verticalScroll(rememberScrollState())), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        Text(
            slide.title.uppercase(),
            style = if (showArt) MaterialTheme.typography.displaySmall else MaterialTheme.typography.headlineMedium.copy(fontFamily = Bricolage, fontWeight = FontWeight.ExtraBold),
            color = Color.White,
            modifier = Modifier.semantics { heading() },
        )
        Text(slide.subtitle, style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium), color = Color.White.copy(alpha = 0.9f))
        // Com letra grande não sobra lugar para o desenho: a frase vem primeiro.
        if (showArt) {
            Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                Box(Modifier.size(200.dp).background(Color.White.copy(alpha = 0.08f), CircleShape), contentAlignment = Alignment.Center) {
                    MurettaIcon(slide.icon, contentDescription = null, size = 104.dp, tint = Brand.Yellow, scales = false)
                }
            }
        }
    }
}

@Composable
private fun Actions(stacked: Boolean, onSignIn: () -> Unit, onSignUp: () -> Unit) {
    val signIn: @Composable (Modifier) -> Unit = { modifier ->
        Button(
            onClick = onSignIn,
            modifier = modifier.heightIn(min = 52.dp),
            shape = MaterialTheme.shapes.extraLarge,
            colors = ButtonDefaults.buttonColors(containerColor = Color.White.copy(alpha = 0.16f), contentColor = Color.White),
        ) { Text("Entrar", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)) }
    }
    if (stacked) {
        Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            PrimaryButton("Criar conta", onClick = onSignUp, modifier = Modifier.fillMaxWidth())
            signIn(Modifier.fillMaxWidth())
        }
    } else {
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            signIn(Modifier.weight(1f))
            PrimaryButton("Criar conta", onClick = onSignUp, modifier = Modifier.weight(1f))
        }
    }
}
