package com.muretta.app

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.muretta.app.core.data.Appearance
import com.muretta.app.core.data.CartRepository
import com.muretta.app.core.data.SettingsRepository
import com.muretta.app.core.network.ConnectivityMonitor
import com.muretta.app.designsystem.theme.MurettaTheme
import com.muretta.app.designsystem.theme.isDark
import com.muretta.app.ui.navigation.SignInRoute
import com.muretta.app.ui.navigation.SignUpRoute
import com.muretta.app.ui.onboarding.OnboardingScreen
import com.muretta.app.ui.shell.AppShell
import dagger.hilt.android.AndroidEntryPoint
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class MainViewModel @Inject constructor(
    private val settings: SettingsRepository,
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

    /** Abertura do primeiro uso: null até ler a preferência. */
    val onboardingSeen: StateFlow<Boolean?> = settings.onboardingSeen
        .map<Boolean, Boolean?> { it }
        .stateIn(viewModelScope, SharingStarted.Eagerly, null)

    fun finishOnboarding() {
        viewModelScope.launch { settings.setOnboardingSeen() }
    }

    val connectivity = connectivityMonitor.state
}

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        splash.setKeepOnScreenCondition { viewModel.appearance.value == null || viewModel.onboardingSeen.value == null }
        enableEdgeToEdge()

        setContent {
            val appearance by viewModel.appearance.collectAsStateWithLifecycle()
            val connectivity by viewModel.connectivity.collectAsStateWithLifecycle()
            val onboardingSeen by viewModel.onboardingSeen.collectAsStateWithLifecycle()
            val cartCount by viewModel.cartCount.collectAsStateWithLifecycle()
            val dark = (appearance ?: Appearance.System).isDark()

            // Ícones da barra de status e de navegação claros/escuros conforme o tema do app
            // (que pode ser diferente do tema do celular).
            // DisposableEffect e não LaunchedEffect: precisa rodar antes do pedido de cada tela (StatusBarIcons).
            DisposableEffect(dark) {
                val style = if (dark) {
                    SystemBarStyle.dark(Color.TRANSPARENT)
                } else {
                    SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
                }
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
                onDispose {}
            }

            MurettaTheme(dark = dark) {
                // Rota para abrir logo depois da abertura do primeiro uso ("Entrar" ou "Criar conta").
                var startAt by remember { mutableStateOf<Any?>(null) }
                when (onboardingSeen) {
                    null -> Unit
                    false -> OnboardingScreen(
                        onSkip = viewModel::finishOnboarding,
                        onSignIn = { startAt = SignInRoute; viewModel.finishOnboarding() },
                        onSignUp = { startAt = SignUpRoute(); viewModel.finishOnboarding() },
                    )
                    true -> AppShell(connectivity = connectivity, cartCount = cartCount, openOnStart = startAt, onOpened = { startAt = null })
                }
            }
        }
    }
}
