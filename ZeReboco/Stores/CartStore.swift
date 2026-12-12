import Foundation
import Observation

struct CartItem: Identifiable, Hashable {
    var id: String { product.id }
    let product: Product
    var quantity: Int

    var totalCents: Int { product.priceCents * quantity }
}

/// Carrinho em memória.
/// SUPOSIÇÃO: some ao fechar o app; persistência entra com a conta (lote 6).
@Observable
final class CartStore {
    static let maxQuantityPerItem = 99

    private(set) var items: [CartItem] = []

    var count: Int { items.reduce(0) { $0 + $1.quantity } }
    var isEmpty: Bool { items.isEmpty }
    var subtotalCents: Int { items.reduce(0) { $0 + $1.totalCents } }

    var deliveryFeeCents: Int {
        if isEmpty || subtotalCents >= SampleData.freeDeliveryFromCents { return 0 }
        return SampleData.deliveryFeeCents
    }

    var totalCents: Int { subtotalCents + deliveryFeeCents }

    /// Quanto falta para o frete grátis (0 se já tem).
    var missingForFreeDeliveryCents: Int {
        max(0, SampleData.freeDeliveryFromCents - subtotalCents)
    }

    func quantity(of product: Product) -> Int {
        items.first { $0.product.id == product.id }?.quantity ?? 0
    }

    func add(_ product: Product, quantity: Int = 1) {
        setQuantity(self.quantity(of: product) + quantity, for: product)
    }

    func setQuantity(_ quantity: Int, for product: Product) {
        let quantity = min(quantity, Self.maxQuantityPerItem)
        if let index = items.firstIndex(where: { $0.product.id == product.id }) {
            if quantity <= 0 {
                items.remove(at: index)
            } else {
                items[index].quantity = quantity
            }
        } else if quantity > 0 {
            items.append(CartItem(product: product, quantity: quantity))
        }
    }

    func remove(atOffsets offsets: IndexSet) {
        items.remove(atOffsets: offsets)
    }

    func clear() {
        items.removeAll()
    }
}
