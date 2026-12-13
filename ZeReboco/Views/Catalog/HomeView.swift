import SwiftUI

/// Aba Início: categorias e destaques da loja.
struct HomeView: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(CatalogStore.self) private var catalog
    @Environment(AccountStore.self) private var account
    @Environment(AppRouter.self) private var router
    @State private var isChoosingAddress = false

    /// 4 colunas normalmente; 2 nos tamanhos de acessibilidade do Dynamic Type.
    private var columns: [GridItem] {
        let count = dynamicTypeSize.isAccessibilitySize ? 2 : 4
        return Array(repeating: GridItem(.flexible(), spacing: Spacing.md), count: count)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    addressBar
                    deliveryBanner
                    quickActions
                    if let error = catalog.errorMessage {
                        Label(error, ph: "exclamationmark.triangle")
                            .font(.inter(.subheadline))
                            .foregroundStyle(.secondary)
                            .padding(.horizontal, Spacing.md)
                    }
                    categoriesSection
                    featuredSection
                }
                .padding(.vertical)
            }
            .background { AppBackground() }
            .navigationTitle("Zé Reboco")
            .sheet(isPresented: $isChoosingAddress) { AddressChooserView() }
            .overlay { if catalog.isLoading && catalog.products.isEmpty { ProgressView() } }
            .navigationDestination(for: Category.self) { CategoryView(category: $0) }
            .navigationDestination(for: Product.self) { ProductDetailView(product: $0) }
        }
    }

    /// Cartão de entrega: neutro, com o laranja só no ícone (regra 60-30-10).
    private var deliveryBanner: some View {
        HStack(spacing: Spacing.md) {
            IconBadge(symbol: "bolt.car.fill", tone: .brand, size: 48)
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text("Entrega em \(catalog.pricing.eta)")
                    .font(.brand(.title3, .extraBold))
                TimelineView(.periodic(from: .now, by: 60)) { context in
                    if let promised = promisedTime(from: context.date) {
                        Text("Pedindo agora, chega até \(promised.formatted(date: .omitted, time: .shortened))")
                            .font(.inter(.subheadline, .medium))
                    }
                }
                Text(bannerSubtitle)
                    .font(.inter(.footnote))
                    .foregroundStyle(catalog.pricing.freeFromCents != nil ? Color.success : Color.secondary)
            }
            Spacer(minLength: 0)
        }
        .card()
        .padding(.horizontal, Spacing.md)
        .accessibilityElement(children: .combine)
    }

    /// Atalhos em círculos, no estilo dos apps de banco: buscar, pedidos, carrinho e endereço.
    private var quickActions: some View {
        HStack(alignment: .top, spacing: 0) {
            quickAction("Buscar", symbol: "magnifyingglass") { router.selectedTab = .search }
            quickAction("Pedidos", symbol: "list.bullet.rectangle.fill") { router.selectedTab = .orders }
            quickAction("Carrinho", symbol: "cart.fill") { router.selectedTab = .cart }
            quickAction("Endereço", symbol: "mappin.circle.fill") { isChoosingAddress = true }
        }
        .padding(.horizontal, Spacing.md)
    }

    private func quickAction(_ title: String, symbol: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: Spacing.sm) {
                Circle()
                    .fill(Color.surface)
                    .frame(width: 56, height: 56)
                    .overlay { PhIcon(symbol, size: 24).foregroundStyle(.primary) }
                    .shadow(color: .black.opacity(0.06), radius: 6, y: 2)
                Text(title)
                    .font(.inter(.caption, .medium))
                    .foregroundStyle(.primary)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }

    /// Barra "Entregar em": endereço escolhido, com toque para trocar.
    private var addressBar: some View {
        Button {
            isChoosingAddress = true
        } label: {
            HStack(spacing: Spacing.sm) {
                PhIcon(account.selectedAddress?.symbol ?? "location.fill")
                    .foregroundStyle(.primary)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 0) {
                    Text("Entregar em")
                        .font(.inter(.caption))
                        .foregroundStyle(.secondary)
                    Text(account.selectedAddress?.firstLine ?? "Escolha o endereço de entrega")
                        .font(.inter(.subheadline, .semibold))
                        .foregroundStyle(.primary)
                        .lineLimit(1)
                }
                PhIcon("chevron.down", size: 12)
                    .foregroundStyle(.secondary)
                    .accessibilityHidden(true)
                Spacer(minLength: 0)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .padding(.horizontal, Spacing.md)
        .accessibilityHint("Toque para trocar o endereço")
    }

    /// Horário prometido: agora + o maior tempo da faixa de entrega ("20–35 min" → 35).
    private func promisedTime(from now: Date) -> Date? {
        let numbers = catalog.pricing.eta.split(whereSeparator: { !$0.isNumber }).compactMap { Int($0) }
        guard let minutes = numbers.max(), minutes > 0 else { return nil }
        return now.addingTimeInterval(TimeInterval(minutes * 60))
    }

    private var bannerSubtitle: String {
        if let freeFrom = catalog.pricing.freeFromCents {
            return "Frete grátis acima de \(Money.format(cents: freeFrom))"
        }
        return "\(catalog.storeName) · entrega \(Money.format(cents: catalog.pricing.feeCents))"
    }

    private var categoriesSection: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            Text("Categorias")
                .font(.brand(.title3))
                .padding(.horizontal, Spacing.md)
            LazyVGrid(columns: columns, spacing: Spacing.md) {
                ForEach(catalog.categories) { category in
                    NavigationLink(value: category) {
                        VStack(spacing: Spacing.sm) {
                            CategoryIcon(category: category, size: 60)
                            Text(category.name)
                                .font(.inter(.caption, .medium))
                                .foregroundStyle(.primary)
                                .lineLimit(2)
                                .multilineTextAlignment(.center)
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, Spacing.md)
        }
    }

    private var featuredSection: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            Text("Destaques")
                .font(.brand(.title3))
                .padding(.horizontal, Spacing.md)
            ScrollView(.horizontal, showsIndicators: false) {
                LazyHStack(alignment: .top, spacing: Spacing.md) {
                    ForEach(catalog.featured) { product in
                        NavigationLink(value: product) {
                            ProductCard(product: product)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, Spacing.md)
            }
        }
    }
}

#Preview {
    HomeView().environment(CartStore(persists: false)).environment(CatalogStore()).environment(AccountStore()).environment(AppRouter())
}
