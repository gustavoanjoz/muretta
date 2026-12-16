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
    NavHost(navController = navController, startDestination = HomeRoute) {
        composable<HomeRoute> {
            HomeScreen(
                contentPadding = contentPadding,
                onOpenStore = { navController.navigate(StoreRoute(it)) },
                onOpenCategory = { id, name, storeId -> navController.navigate(CategoryRoute(id, name, storeId)) },
                onOpenAllCategories = { navController.navigate(AllCategoriesRoute) },
                onOpenAccount = { navController.navigate(AccountRoute) },
            )
        }
        composable<SearchRoute> { SearchScreen(contentPadding = contentPadding, onBrowse = goHome) }
        composable<CartRoute> { CartScreen(contentPadding = contentPadding, onBrowse = goHome) }
        composable<OrdersRoute> { OrdersScreen(contentPadding = contentPadding, onBrowse = goHome) }
        composable<AccountRoute> { AccountScreen(onBack = navController::navigateUp) }
        composable<StoreRoute> { StoreScreen(onBack = navController::navigateUp) }
        composable<CategoryRoute> { CategoryScreen(onBack = navController::navigateUp) }
        composable<AllCategoriesRoute> {
            AllCategoriesScreen(
                onBack = navController::navigateUp,
                onOpenCategory = { id, name, storeId -> navController.navigate(CategoryRoute(id, name, storeId)) },
            )
        }
    }
}
