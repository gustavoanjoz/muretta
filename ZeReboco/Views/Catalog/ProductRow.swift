import SwiftUI

/// Linha de produto para listas (categoria, busca).
struct ProductRow: View {
    let product: Product
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        // Nos tamanhos de acessibilidade a foto sobe: o nome usa a largura toda e não quebra no meio da palavra.
        let layout = dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: Spacing.sm))
            : AnyLayout(HStackLayout(spacing: Spacing.md))
        layout {
            ProductThumbnail(symbol: product.symbol, imageURL: product.imageURL)
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(product.name)
                    .font(.inter(.body))
                    .lineLimit(dynamicTypeSize.isLarge ? nil : 2)
                PriceText(cents: product.priceCents, style: .subheadline)
                    .font(.inter(.subheadline, .semibold))
            }
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .combine)
    }
}

#Preview {
    List { ProductRow(product: SampleData.products[0]) }
}
