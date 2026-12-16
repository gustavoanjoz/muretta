package com.zereboco.app.ui.navigation

import androidx.annotation.DrawableRes
import com.zereboco.app.designsystem.icon.ZeIcons
import kotlinx.serialization.Serializable

// Rotas com tipo (Navigation Compose): argumentos conferidos pelo compilador.

@Serializable data object HomeRoute
@Serializable data object SearchRoute
@Serializable data object CartRoute
@Serializable data object OrdersRoute
@Serializable data object AccountRoute
@Serializable data object AllCategoriesRoute
@Serializable data class StoreRoute(val storeId: String)
@Serializable data class ProductRoute(val productId: String, val storeId: String)
@Serializable data object SignInRoute
@Serializable data class SignUpRoute(val contact: String? = null)
@Serializable data object ProfileRoute
@Serializable data object AppearanceRoute
@Serializable data object ServerRoute
@Serializable data object StorageRoute
@Serializable data object AddressesRoute
@Serializable data object AddressFormRoute
@Serializable data object CheckoutRoute
@Serializable data class OrderRoute(val orderId: String, val asStore: Boolean = false)
@Serializable data object MerchantRoute
@Serializable data class CategoryRoute(val categoryId: String, val categoryName: String, val storeId: String?)

/** Abas da barra de navegação (Início, Busca, Carrinho, Pedidos), na ordem dos apps iOS e RN. */
enum class TopLevel(
    val route: Any,
    val label: String,
    @DrawableRes val icon: Int,
    @DrawableRes val selectedIcon: Int,
) {
    Home(HomeRoute, "Início", ZeIcons.Home, ZeIcons.HomeFill),
    Search(SearchRoute, "Busca", ZeIcons.Search, ZeIcons.Search),
    Cart(CartRoute, "Carrinho", ZeIcons.Cart, ZeIcons.CartFill),
    Orders(OrdersRoute, "Pedidos", ZeIcons.Orders, ZeIcons.OrdersFill),
}
