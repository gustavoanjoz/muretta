import SwiftUI

/// Linha de produto para listas (categoria, busca).
struct ProductRow: View {
    let product: Product

    var body: some View {
        HStack(spacing: Spacing.md) {
            ProductThumbnail(symbol: product.symbol)
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(product.name)
                    .font(.body)
                    .lineLimit(2)
                Text("por \(product.unit)")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                Text(product.formattedPrice)
                    .font(.subheadline.weight(.semibold))
            }
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .combine)
    }
}

#Preview {
    List { ProductRow(product: SampleData.products[0]) }
}
