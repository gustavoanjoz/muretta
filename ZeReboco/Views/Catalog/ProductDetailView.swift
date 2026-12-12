import SwiftUI

/// Tela de produto. O botão de adicionar ao carrinho chega no lote 4.
struct ProductDetailView: View {
    let product: Product

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.md) {
                ProductThumbnail(symbol: product.symbol, size: 220)
                    .frame(maxWidth: .infinity)
                    .padding(.top)

                VStack(alignment: .leading, spacing: Spacing.xs) {
                    if let category = SampleData.category(for: product) {
                        Text(category.name.uppercased())
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color.brandText)
                    }
                    Text(product.name)
                        .font(.title2.bold())
                    Text("\(product.formattedPrice) por \(product.unit)")
                        .font(.title3)
                }

                Text(product.detail)
                    .font(.body)
                    .foregroundStyle(.secondary)

                GroupBox {
                    LabeledContent {
                        Text(SampleData.deliveryETA)
                    } label: {
                        Label("Entrega", systemImage: "clock")
                    }
                    Divider()
                    LabeledContent {
                        Text(SampleData.storeName)
                    } label: {
                        Label("Vendido por", systemImage: "storefront")
                    }
                }
            }
            .padding(.horizontal, Spacing.md)
        }
        .navigationBarTitleDisplayMode(.inline)
    }
}

#Preview {
    NavigationStack {
        ProductDetailView(product: SampleData.products[0])
    }
}
