import SwiftUI

/// Navegação principal por abas, no padrão do iOS.
/// Cada aba ganha conteúdo de verdade nos próximos lotes.
struct RootView: View {
    var body: some View {
        TabView {
            Tab("Início", systemImage: "house.fill") {
                PlaceholderScreen(title: "Início", symbol: "hammer.fill",
                                  message: "O catálogo por categoria chega no lote 2.")
            }
            Tab("Busca", systemImage: "magnifyingglass") {
                PlaceholderScreen(title: "Busca", symbol: "magnifyingglass",
                                  message: "A busca de produtos chega no lote 3.")
            }
            Tab("Carrinho", systemImage: "cart.fill") {
                PlaceholderScreen(title: "Carrinho", symbol: "cart",
                                  message: "O carrinho chega no lote 4.")
            }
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
    RootView().tint(.brand)
}
