import SwiftUI

/// Aba Início: categorias e destaques da loja.
struct HomeView: View {
    private let columns = Array(repeating: GridItem(.flexible(), spacing: 12), count: 4)

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    deliveryBanner
                    categoriesSection
                    featuredSection
                }
                .padding(.vertical)
            }
            .navigationTitle("Zé Reboco")
            .navigationDestination(for: Category.self) { CategoryView(category: $0) }
            .navigationDestination(for: Product.self) { ProductDetailView(product: $0) }
        }
    }

    private var deliveryBanner: some View {
        HStack(spacing: 12) {
            Image(systemName: "bolt.car.fill")
                .font(.title2)
                .foregroundStyle(.white)
            VStack(alignment: .leading, spacing: 2) {
                Text("Entrega em \(SampleData.deliveryETA)")
                    .font(.headline)
                Text("Frete grátis acima de \(Money.format(cents: SampleData.freeDeliveryFromCents))")
                    .font(.subheadline)
            }
            .foregroundStyle(.white)
            Spacer(minLength: 0)
        }
        .padding()
        .background(Color.brand, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        .padding(.horizontal)
    }

    private var categoriesSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Categorias")
                .font(.title3.bold())
                .padding(.horizontal)
            LazyVGrid(columns: columns, spacing: 16) {
                ForEach(SampleData.categories) { category in
                    NavigationLink(value: category) {
                        VStack(spacing: 6) {
                            ProductThumbnail(symbol: category.symbol, size: 60)
                            Text(category.name)
                                .font(.caption)
                                .foregroundStyle(.primary)
                                .lineLimit(1)
                                .minimumScaleFactor(0.8)
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal)
        }
    }

    private var featuredSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Destaques")
                .font(.title3.bold())
                .padding(.horizontal)
            ScrollView(.horizontal, showsIndicators: false) {
                LazyHStack(alignment: .top, spacing: 12) {
                    ForEach(SampleData.featured) { product in
                        NavigationLink(value: product) {
                            ProductCard(product: product)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal)
            }
        }
    }
}

#Preview {
    HomeView().tint(.brand)
}
