import SwiftUI

/// Navegação principal por abas, no padrão do iOS.
struct RootView: View {
    @Environment(CartStore.self) private var cart
    @Environment(AppRouter.self) private var router
    @Environment(OrderStore.self) private var orders

    var body: some View {
        @Bindable var router = router
        TabView(selection: $router.selectedTab) {
            Tab("Início", systemImage: "house.fill", value: AppTab.home) {
                HomeView()
            }
            Tab("Carrinho", systemImage: "cart.fill", value: AppTab.cart) {
                CartView()
            }
            .badge(cart.count)
            Tab("Pedidos", systemImage: "list.bullet.rectangle.fill", value: AppTab.orders) {
                OrdersView()
            }
            .badge(orders.activeOrders.count)
            // No iOS 26 a aba de busca fica separada, à direita da barra de vidro.
            Tab("Busca", systemImage: "magnifyingglass", value: AppTab.search, role: .search) {
                SearchView()
            }
        }
        .minimizeTabBarOnScroll()
    }
}

#Preview {
    RootView()
        .environment(CartStore())
        .environment(OrderStore())
        .environment(AppRouter())
        .tint(.brand)
}
