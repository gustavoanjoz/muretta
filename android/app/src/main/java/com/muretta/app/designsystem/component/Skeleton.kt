package com.muretta.app.designsystem.component

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import com.muretta.app.designsystem.theme.MurettaTheme

/**
 * Esqueleto de carregamento: bloco cinza que pulsa devagar. A animação roda só na camada
 * gráfica (graphicsLayer), sem recompor a tela a cada quadro: leve em aparelho barato.
 */
@Composable
fun SkeletonBox(modifier: Modifier = Modifier, shape: Shape = MaterialTheme.shapes.small) {
    val transition = rememberInfiniteTransition(label = "esqueleto")
    val alpha = transition.animateFloat(
        initialValue = 1f,
        targetValue = 0.45f,
        animationSpec = infiniteRepeatable(tween(900, easing = LinearEasing), RepeatMode.Reverse),
        label = "alfa",
    )
    Box(
        modifier
            .graphicsLayer { this.alpha = alpha.value }
            .background(MurettaTheme.colors.placeholder, shape),
    )
}
