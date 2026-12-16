package com.zereboco.app.ui.navigation

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.runtime.Composable
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.zereboco.app.ui.account.AccountScreen
import com.zereboco.app.ui.cart.CartScreen
import com.zereboco.app.ui.category.AllCategoriesScreen
import com.zereboco.app.ui.category.CategoryScreen
import com.zereboco.app.ui.home.HomeScreen
import com.zereboco.app.ui.orders.OrdersScreen
import com.zereboco.app.ui.product.ProductScreen
import com.zereboco.app.ui.search.SearchScreen
import com.zereboco.app.ui.store.StoreScreen

@Composable
fun ZeRebocoNavHost(navController: NavHostController, contentPadding: PaddingValues) {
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
            CartScreen(contentPadding = contentPadding, onBrowse = goHome, onOpenStore = openStore, onOpenProduct = openProduct)
        }
        composable<OrdersRoute> { OrdersScreen(contentPadding = contentPadding, onBrowse = goHome) }
        composable<AccountRoute> { AccountScreen(onBack = navController::navigateUp) }
        composable<StoreRoute> { StoreScreen(onBack = navController::navigateUp, onOpenProduct = openProduct) }
        composable<CategoryRoute> { CategoryScreen(onBack = navController::navigateUp, onOpenProduct = openProduct) }
        composable<ProductRoute> {
            ProductScreen(onBack = navController::navigateUp, onOpenStore = openStore, onOpenCart = goCart)
        }
        composable<AllCategoriesRoute> {
            AllCategoriesScreen(
                onBack = navController::navigateUp,
                onOpenCategory = { id, name, storeId -> navController.navigate(CategoryRoute(id, name, storeId)) },
            )
        }
    }
}
