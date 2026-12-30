package com.muretta.app.ui.navigation

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.muretta.app.ui.account.AccountScreen
import com.muretta.app.ui.account.AppearanceScreen
import com.muretta.app.ui.account.ProfileScreen
import com.muretta.app.ui.account.ServerScreen
import com.muretta.app.ui.account.StorageScreen
import com.muretta.app.ui.address.AddressFormScreen
import com.muretta.app.ui.address.AddressListScreen
import com.muretta.app.ui.auth.SignInScreen
import com.muretta.app.ui.auth.SignUpScreen
import com.muretta.app.ui.cart.CartScreen
import com.muretta.app.ui.category.AllCategoriesScreen
import com.muretta.app.ui.category.CategoryScreen
import com.muretta.app.ui.checkout.CheckoutScreen
import com.muretta.app.ui.home.HomeScreen
import com.muretta.app.ui.merchant.MerchantScreen
import com.muretta.app.ui.orders.OrderDetailScreen
import com.muretta.app.ui.orders.OrdersScreen
import com.muretta.app.ui.product.ProductScreen
import com.muretta.app.ui.search.SearchScreen
import com.muretta.app.ui.shell.LocalSnackbar
import com.muretta.app.ui.store.StoreScreen
import kotlinx.coroutines.launch

@Composable
fun MurettaNavHost(navController: NavHostController, contentPadding: PaddingValues) {
    // Avisos que aparecem depois de a tela fechar (ex.: "Olá, Maria!") usam o escopo do app, não o da tela.
    val snackbar = LocalSnackbar.current
    val scope = rememberCoroutineScope()
    val closeWith: (String) -> Unit = { message ->
        navController.popBackStack()
        scope.launch { snackbar.showSnackbar(message) }
    }
    val goHome = {
        navController.navigate(HomeRoute) {
            popUpTo(navController.graph.findStartDestination().id) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }
    val goCart = {
        navController.navigate(CartRoute) {
            popUpTo(navController.graph.findStartDestination().id) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }
    val openProduct: (String, String) -> Unit = { productId, storeId -> navController.navigate(ProductRoute(productId, storeId)) }
    val openStore: (String) -> Unit = { navController.navigate(StoreRoute(it)) }
    NavHost(navController = navController, startDestination = HomeRoute) {
        composable<HomeRoute> {
            HomeScreen(
                contentPadding = contentPadding,
                onOpenStore = openStore,
                onOpenProduct = openProduct,
                onOpenCategory = { id, name, storeId -> navController.navigate(CategoryRoute(id, name, storeId)) },
                onOpenAllCategories = { navController.navigate(AllCategoriesRoute) },
                onOpenAccount = { navController.navigate(AccountRoute) },
                onOpenAddresses = { navController.navigate(AddressesRoute) },
            )
        }
        composable<SearchRoute> {
            SearchScreen(
                contentPadding = contentPadding,
                onOpenProduct = openProduct,
                onOpenCategory = { id, name, storeId -> navController.navigate(CategoryRoute(id, name, storeId)) },
            )
        }
        composable<CartRoute> {
            CartScreen(
                contentPadding = contentPadding,
                onBrowse = goHome,
                onOpenStore = openStore,
                onOpenProduct = openProduct,
                onCheckout = { navController.navigate(CheckoutRoute) },
            )
        }
        composable<OrdersRoute> {
            OrdersScreen(
                contentPadding = contentPadding,
                onBrowse = goHome,
                onSignIn = { navController.navigate(SignInRoute) },
                onOpenOrder = { navController.navigate(OrderRoute(it)) },
            )
        }
        composable<CheckoutRoute> {
            CheckoutScreen(
                onBack = navController::navigateUp,
                onSignIn = { navController.navigate(SignInRoute) },
                onChooseAddress = { navController.navigate(AddressesRoute) },
                onPlaced = { id ->
                    // Pedido feito: o checkout sai da pilha (voltar não reabre um carrinho já pedido).
                    navController.navigate(OrderRoute(id)) { popUpTo<CheckoutRoute> { inclusive = true } }
                    scope.launch { snackbar.showSnackbar("Pedido enviado para a loja.") }
                },
                onOpenOrders = {
                    navController.navigate(OrdersRoute) {
                        popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                        launchSingleTop = true
                    }
                },
            )
        }
        composable<OrderRoute> { OrderDetailScreen(onBack = navController::navigateUp) }
        composable<AccountRoute> {
            AccountScreen(
                onBack = navController::navigateUp,
                onSignIn = { navController.navigate(SignInRoute) },
                onOpenProfile = { navController.navigate(ProfileRoute) },
                onOpenAddresses = { navController.navigate(AddressesRoute) },
                onOpenAppearance = { navController.navigate(AppearanceRoute) },
                onOpenServer = { navController.navigate(ServerRoute) },
                onOpenStorage = { navController.navigate(StorageRoute) },
                onOpenMerchant = { navController.navigate(MerchantRoute) },
            )
        }
        composable<AddressesRoute> {
            AddressListScreen(onBack = navController::navigateUp, onAdd = { navController.navigate(AddressFormRoute) })
        }
        composable<AddressFormRoute> {
            AddressFormScreen(onClose = navController::navigateUp, onSaved = { closeWith("Endereço salvo. Mostrando lojas perto dele.") })
        }
        composable<AppearanceRoute> { AppearanceScreen(onBack = navController::navigateUp) }
        composable<ServerRoute> { ServerScreen(onBack = navController::navigateUp) }
        composable<StorageRoute> { StorageScreen(onBack = navController::navigateUp) }
        composable<MerchantRoute> {
            MerchantScreen(onBack = navController::navigateUp, onOpenOrder = { navController.navigate(OrderRoute(it, asStore = true)) })
        }
        composable<ProfileRoute> { ProfileScreen(onBack = navController::navigateUp, onSaved = { closeWith("Dados salvos.") }) }
        composable<SignInRoute> {
            SignInScreen(
                onClose = navController::navigateUp,
                onSignedIn = closeWith,
                // O cadastro entra no lugar da tela de entrar: ao terminar, volta para onde a pessoa estava.
                onSignUp = { contact ->
                    navController.navigate(SignUpRoute(contact)) { popUpTo<SignInRoute> { inclusive = true } }
                },
            )
        }
        composable<SignUpRoute> { SignUpScreen(onClose = navController::navigateUp, onDone = closeWith) }
        composable<StoreRoute> { StoreScreen(onBack = navController::navigateUp, onOpenProduct = openProduct) }
        composable<CategoryRoute> { CategoryScreen(onBack = navController::navigateUp, onOpenProduct = openProduct) }
        composable<ProductRoute> {
            ProductScreen(onBack = navController::navigateUp, onOpenStore = openStore, onOpenCart = goCart, onOpenProduct = openProduct)
        }
        composable<AllCategoriesRoute> {
            AllCategoriesScreen(
                onBack = navController::navigateUp,
                onOpenCategory = { id, name, storeId -> navController.navigate(CategoryRoute(id, name, storeId)) },
            )
        }
    }
}
