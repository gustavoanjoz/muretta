package com.muretta.app.ui.address

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.muretta.app.BuildConfig
import com.muretta.app.core.model.GeoPoint
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.designsystem.icon.MurettaIcons
import com.muretta.app.designsystem.theme.MurettaTheme
import org.osmdroid.config.Configuration
import org.osmdroid.events.DelayedMapListener
import org.osmdroid.events.MapListener
import org.osmdroid.events.ScrollEvent
import org.osmdroid.events.ZoomEvent
import org.osmdroid.tileprovider.tilesource.TileSourceFactory
import org.osmdroid.views.CustomZoomButtonsController
import org.osmdroid.views.MapView
import org.osmdroid.util.GeoPoint as OsmPoint

/**
 * Mapa do OpenStreetMap (sem chave e sem cobrança) com o pino fixo no centro: a pessoa arrasta o
 * mapa até o portão. Os quadros do mapa ficam no cache do app (até 20 MB), então abrir de novo
 * a mesma região não gasta dados.
 */
@Composable
fun AddressMap(center: GeoPoint, onCenterChange: (GeoPoint) -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val onChange by rememberUpdatedState(onCenterChange)
    val map = remember { createMap(context, center) }

    DisposableEffect(lifecycle, map) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> map.onResume()
                Lifecycle.Event.ON_PAUSE -> map.onPause()
                else -> Unit
            }
        }
        lifecycle.addObserver(observer)
        if (lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) map.onResume()
        // Só avisa depois que o mapa parou de mexer (não recompõe a cada quadro do arrasto).
        val listener = DelayedMapListener(
            object : MapListener {
                override fun onScroll(event: ScrollEvent?): Boolean {
                    val c = map.mapCenter
                    onChange(GeoPoint(c.latitude, c.longitude))
                    return false
                }

                override fun onZoom(event: ZoomEvent?): Boolean = false
            },
            300,
        )
        map.addMapListener(listener)
        onDispose {
            lifecycle.removeObserver(observer)
            map.removeMapListener(listener)
            map.onPause()
            map.onDetach()
        }
    }

    Box(modifier.semantics { contentDescription = "Mapa. Arraste para colocar o pino no local da entrega." }) {
        AndroidView(factory = { map }, modifier = Modifier.fillMaxSize())
        // Pino no centro: a ponta encosta no centro do mapa.
        MurettaIcon(
            MurettaIcons.MapPinFill,
            contentDescription = null,
            size = 40.dp,
            tint = MurettaTheme.colors.brandFill,
            modifier = Modifier.align(Alignment.Center).offset(y = (-20).dp),
        )
        Text(
            "© OpenStreetMap",
            style = MaterialTheme.typography.labelSmall,
            color = Color.Black,
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .background(Color.White.copy(alpha = 0.8f))
                .padding(horizontal = 4.dp, vertical = 1.dp),
        )
    }
}

private fun createMap(context: Context, center: GeoPoint): MapView {
    Configuration.getInstance().apply {
        // A política dos servidores do OpenStreetMap pede um nome de app no User-Agent.
        userAgentValue = "Muretta-Android/${BuildConfig.VERSION_NAME} (${BuildConfig.APPLICATION_ID})"
        osmdroidBasePath = context.cacheDir.resolve("mapa")
        osmdroidTileCache = context.cacheDir.resolve("mapa/quadros")
        tileFileSystemCacheMaxBytes = 20L * 1024 * 1024
        tileFileSystemCacheTrimBytes = 15L * 1024 * 1024
    }
    return MapView(context).apply {
        setTileSource(TileSourceFactory.MAPNIK)
        setMultiTouchControls(true)
        zoomController.setVisibility(CustomZoomButtonsController.Visibility.NEVER)
        isTilesScaledToDpi = true
        minZoomLevel = 4.0
        maxZoomLevel = 19.0
        controller.setZoom(17.5)
        controller.setCenter(OsmPoint(center.lat, center.lng))
    }
}
