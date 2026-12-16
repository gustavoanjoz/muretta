package com.zereboco.app

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.zereboco.app.core.data.Appearance
import com.zereboco.app.core.data.CartRepository
import com.zereboco.app.core.data.SettingsRepository
import com.zereboco.app.core.network.ConnectivityMonitor
import com.zereboco.app.designsystem.theme.ZeRebocoTheme
import com.zereboco.app.designsystem.theme.isDark
import com.zereboco.app.ui.shell.AppShell
import dagger.hilt.android.AndroidEntryPoint
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

@HiltViewModel
class MainViewModel @Inject constructor(
    settings: SettingsRepository,
    connectivityMonitor: ConnectivityMonitor,
    cart: CartRepository,
) : ViewModel() {
    /** Número na aba Carrinho. */
    val cartCount: StateFlow<Int> = cart.cart.map { it.count }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)

    /** null até ler a preferência (a abertura fica na tela até lá: sem piscar o tema errado). */
    val appearance: StateFlow<Appearance?> = settings.appearance
        .map<Appearance, Appearance?> { it }
        .stateIn(viewModelScope, SharingStarted.Eagerly, null)

    val connectivity = connectivityMonitor.state
}

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        splash.setKeepOnScreenCondition { viewModel.appearance.value == null }
        enableEdgeToEdge()

        setContent {
            val appearance by viewModel.appearance.collectAsStateWithLifecycle()
            val connectivity by viewModel.connectivity.collectAsStateWithLifecycle()
            val cartCount by viewModel.cartCount.collectAsStateWithLifecycle()
            val dark = (appearance ?: Appearance.System).isDark()

            // Ícones da barra de status e de navegação claros/escuros conforme o tema do app
            // (que pode ser diferente do tema do celular).
            LaunchedEffect(dark) {
                val style = if (dark) {
                    SystemBarStyle.dark(Color.TRANSPARENT)
                } else {
                    SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
                }
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
            }

            ZeRebocoTheme(dark = dark) {
                AppShell(connectivity = connectivity, cartCount = cartCount)
            }
        }
    }
}
