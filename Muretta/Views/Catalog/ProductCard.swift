import SwiftUI

/// Cartão de produto para carrosséis horizontais (destaques).
struct ProductCard: View {
    let product: Product
    @Environment(CatalogStore.self) private var catalog
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @ScaledMetric(relativeTo: .subheadline) private var scaledWidth: CGFloat = 120

    /// O card alarga com o texto, até caber um card inteiro e um pedaço do próximo.
    private var width: CGFloat { min(max(120, scaledWidth), 240) }

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            ProductThumbnail(symbol: product.symbol, imageURL: product.imageURL, size: width)
            Text(product.name)
                .font(.inter(.subheadline))
                .foregroundStyle(.primary)
                .lineLimit(dynamicTypeSize.isAccessibilitySize ? 5 : 3, reservesSpace: true)
                .multilineTextAlignment(.leading)
            PriceText(cents: product.priceCents, style: .body)
                .foregroundStyle(.primary)
            // Loja que vende (marketplace).
            let store = catalog.storeInfo(for: product)
            HStack(spacing: Spacing.xs) {
                StoreAvatar(store: store, size: 18)
                Text(store.name)
                    .font(.inter(.caption2, .medium))
                    .foregroundStyle(Color.muted)
                    .lineLimit(dynamicTypeSize.isLarge ? 2 : 1, reservesSpace: true)
                    .multilineTextAlignment(.leading)
            }
        }
        .frame(width: width, alignment: .leading)
        .card(padding: Spacing.sm)
        .accessibilityElement(children: .combine)
    }
}

#Preview {
    ProductCard(product: SampleData.products[0]).padding().environment(CatalogStore())
}
