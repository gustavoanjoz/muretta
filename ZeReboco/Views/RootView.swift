import SwiftUI

/// Navegação principal por abas, no padrão do iOS.
/// Cada aba ganha conteúdo de verdade nos próximos lotes.
struct RootView: View {
    @Environment(CartStore.self) private var cart

    var body: some View {
        TabView {
            Tab("Início", systemImage: "house.fill") {
                HomeView()
            }
            Tab("Busca", systemImage: "magnifyingglass") {
                SearchView()
            }
            Tab("Carrinho", systemImage: "cart.fill") {
                CartView()
            }
            .badge(cart.count)
            Tab("Pedidos", systemImage: "list.bullet.rectangle.fill") {
                PlaceholderScreen(title: "Pedidos", symbol: "shippingbox",
                                  message: "Os pedidos chegam no lote 5.")
            }
        }
    }
}

private struct PlaceholderScreen: View {
    let title: String
    let symbol: String
    let message: String

    var body: some View {
        NavigationStack {
            ContentUnavailableView(title, systemImage: symbol, description: Text(message))
                .navigationTitle(title)
        }
    }
}

#Preview {
    RootView()
        .environment(CartStore())
        .tint(.brand)
}
