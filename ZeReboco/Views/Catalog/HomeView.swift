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
                    hero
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

    /// Topo no estilo dos apps de banco: o prazo em número grande, centralizado, sobre o gradiente,
    /// com o endereço numa pílula para trocar (como o seletor de contas).
    private var hero: some View {
        VStack(spacing: Spacing.sm) {
            Button {
                isChoosingAddress = true
            } label: {
                HStack(spacing: Spacing.xs) {
                    PhIcon(account.selectedAddress?.symbol ?? "location.fill", size: 16)
                    Text(account.selectedAddress?.firstLine ?? "Escolha o endereço")
                        .lineLimit(1)
                    PhIcon("chevron.down", size: 12)
                }
                .font(.inter(.subheadline, .semibold))
                .foregroundStyle(.primary)
                .padding(.horizontal, Spacing.md)
                .padding(.vertical, Spacing.sm)
                .background(.ultraThinMaterial, in: Capsule())
            }
            .buttonStyle(.plain)
            .accessibilityHint("Toque para trocar o endereço de entrega")

            Text("Entrega em")
                .font(.inter(.subheadline, .medium))
                .foregroundStyle(.secondary)
                .padding(.top, Spacing.sm)
            HStack(alignment: .firstTextBaseline, spacing: Spacing.xs) {
                Text(etaParts.number)
                    .font(.custom(AppFonts.Brand.extraBold.rawValue, size: 52, relativeTo: .largeTitle))
                    .minimumScaleFactor(0.6)
                    .lineLimit(1)
                Text(etaParts.unit)
                    .font(.brand(.title3, .bold))
            }
            .padding(.vertical, Spacing.xs)
            TimelineView(.periodic(from: .now, by: 60)) { context in
                if let promised = promisedTime(from: context.date) {
                    Text("Pedindo agora, chega até \(promised.formatted(date: .omitted, time: .shortened))")
                        .font(.inter(.subheadline, .medium))
                }
            }
            Text(bannerSubtitle)
                .font(.inter(.footnote, .medium))
                .foregroundStyle(catalog.pricing.freeFromCents != nil ? Color.success : Color.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.horizontal, Spacing.md)
        .padding(.top, Spacing.sm)
        .accessibilityElement(children: .contain)
    }

    /// "20–35 min" → ("20–35", "min").
    private var etaParts: (number: String, unit: String) {
        let eta = catalog.pricing.eta
        guard let space = eta.lastIndex(of: " ") else { return (eta, "") }
        return (String(eta[..<space]), String(eta[eta.index(after: space)...]))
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
