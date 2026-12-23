package com.muretta.app.ui.shell

import androidx.compose.ui.unit.Density
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.muretta.app.core.network.Connectivity
import com.muretta.app.designsystem.component.ConnectivityBanner
import com.muretta.app.designsystem.icon.MurettaIcon
import com.muretta.app.ui.navigation.TopLevel
import com.muretta.app.ui.navigation.MurettaNavHost

/** Avisos rápidos (snack bar) de qualquer tela. */
val LocalSnackbar = staticCompositionLocalOf<SnackbarHostState> { error("Sem SnackbarHostState") }

/** Estado da internet para qualquer tela (aviso, tentar de novo quando a conexão volta). */
val LocalConnectivity = staticCompositionLocalOf { Connectivity.Unknown }

/**
 * Moldura do app: conteúdo, aviso de sem internet/conexão lenta e a barra de abas do M3
 * (só nas telas de aba; produto, loja e conta abrem por cima, sem a barra).
 */
@Composable
fun AppShell(
    connectivity: Connectivity,
    cartCount: Int,
    /** Tela para abrir por cima da Início assim que a moldura aparece (vindo da abertura do primeiro uso). */
    openOnStart: Any? = null,
    onOpened: () -> Unit = {},
    navController: NavHostController = rememberNavController(),
) {
    val snackbar = remember { SnackbarHostState() }
    val entry by navController.currentBackStackEntryAsState()
    val destination = entry?.destination
    val currentTab = TopLevel.entries.firstOrNull { tab -> destination?.hierarchy?.any { it.hasRoute(tab.route::class) } == true }

    CompositionLocalProvider(LocalSnackbar provides snackbar, LocalConnectivity provides connectivity) {
        Scaffold(
            snackbarHost = { SnackbarHost(snackbar) },
            // Cada tela cuida das próprias margens do sistema (topo roxo da Início, barras das outras).
            contentWindowInsets = WindowInsets(0),
            bottomBar = {
                Column {
                    ConnectivityBanner(
                        connectivity,
                        modifier = if (currentTab == null) Modifier.windowInsetsPadding(WindowInsets.navigationBars) else Modifier,
                    )
                    // A barra tem altura fixa: os nomes das abas crescem até 1,3x, para não quebrar no meio.
                    val density = LocalDensity.current
                    val barDensity = Density(density.density, density.fontScale.coerceAtMost(1.3f))
                    if (currentTab != null) CompositionLocalProvider(LocalDensity provides barDensity) {
                        NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
                            TopLevel.entries.forEach { tab ->
                                val selected = tab == currentTab
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = {
                                        navController.navigate(tab.route) {
                                            popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                            launchSingleTop = true
                                            restoreState = true
                                        }
                                    },
                                    icon = {
                                        val badge = if (tab == TopLevel.Cart && cartCount > 0) cartCount else 0
                                        BadgedBox(badge = {
                                            if (badge > 0) {
                                                Badge(containerColor = MaterialTheme.colorScheme.primary, contentColor = MaterialTheme.colorScheme.onPrimary) {
                                                    Text(if (badge > 99) "99+" else badge.toString())
                                                }
                                            }
                                        }) {
                                            MurettaIcon(if (selected) tab.selectedIcon else tab.icon, contentDescription = null)
                                        }
                                    },
                                    label = { Text(tab.label, style = MaterialTheme.typography.labelMedium) },
                                    modifier = Modifier.semantics {
                                        if (tab == TopLevel.Cart && cartCount > 0) {
                                            stateDescription = if (cartCount == 1) "1 item" else "$cartCount itens"
                                        }
                                    },
                                    alwaysShowLabel = true,
                                    colors = NavigationBarItemDefaults.colors(
                                        selectedIconColor = MaterialTheme.colorScheme.onSecondaryContainer,
                                        selectedTextColor = MaterialTheme.colorScheme.onSurface,
                                        indicatorColor = MaterialTheme.colorScheme.secondaryContainer,
                                        unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                        unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                    ),
                                )
                            }
                        }
                    }
                }
            },
        ) { padding ->
            MurettaNavHost(navController = navController, contentPadding = padding)
            // Depois do NavHost: o gráfico de telas já existe.
            LaunchedEffect(openOnStart) {
                if (openOnStart != null) {
                    navController.navigate(openOnStart)
                    onOpened()
                }
            }
        }
    }
}
