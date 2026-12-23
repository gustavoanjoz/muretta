package com.muretta.app.designsystem.component

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import coil3.request.ImageRequest
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.MurettaTheme

/**
 * Foto da internet com fundo de espera e ícone quando falha (nunca um buraco na tela).
 * O Coil decodifica a foto no tamanho do espaço em que ela aparece (não a foto inteira),
 * guarda em memória e em disco, e cancela o download quando o item sai da tela.
 */
@Composable
fun RemoteImage(
    url: String?,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    contentScale: ContentScale = ContentScale.Fit,
    background: Color = MurettaTheme.colors.placeholder,
) {
    var failed by remember(url) { mutableStateOf(url == null) }
    val context = LocalContext.current
    val request = remember(url) {
        ImageRequest.Builder(context).data(url).build()
    }
    Box(modifier.background(background), contentAlignment = Alignment.Center) {
        if (failed) {
            MurettaIcon(MurettaIcons.Package, contentDescription = null, size = 28.dp, tint = MaterialTheme.colorScheme.outline)
        } else {
            AsyncImage(
                model = request,
                contentDescription = contentDescription,
                contentScale = contentScale,
                onError = { failed = true },
                modifier = Modifier.matchParentSize(),
            )
        }
    }
}
