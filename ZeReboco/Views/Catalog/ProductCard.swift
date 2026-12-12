import SwiftUI

/// Cartão de produto para carrosséis horizontais (destaques).
struct ProductCard: View {
    let product: Product

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            ProductThumbnail(symbol: product.symbol, size: 120)
            Text(product.name)
                .font(.subheadline)
                .foregroundStyle(.primary)
                .lineLimit(2, reservesSpace: true)
                .multilineTextAlignment(.leading)
            Text(product.formattedPrice)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.primary)
        }
        .frame(width: 120, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

#Preview {
    ProductCard(product: SampleData.products[0]).padding()
}
