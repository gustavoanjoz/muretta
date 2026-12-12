import Foundation
import Observation

/// Pedidos feitos no app.
/// SUPOSIÇÃO: ficam só na memória e o status avança sozinho a cada ~8 s, como simulação.
/// No lote 7 isso vira POST /v1/orders e o WebSocket /v1/orders/:id/live.
@Observable
@MainActor
final class OrderStore {
    private(set) var orders: [Order] = []
    private var nextNumber = 1001
    var stepInterval: Duration = .seconds(8)

    @discardableResult
    func place(items: [CartItem], address: String, notes: String,
               payment: PaymentMethod, changeForCents: Int?, deliveryFeeCents: Int) -> Order {
        let order = Order(
            id: UUID(),
            number: nextNumber,
            createdAt: .now,
            items: items,
            address: address,
            notes: notes,
            payment: payment,
            changeForCents: changeForCents,
            deliveryFeeCents: deliveryFeeCents,
            status: .received
        )
        nextNumber += 1
        orders.insert(order, at: 0)
        simulateProgress(of: order.id)
        return order
    }

    func order(id: UUID) -> Order? {
        orders.first { $0.id == id }
    }

    var activeOrders: [Order] { orders.filter { $0.status != .delivered } }
    var pastOrders: [Order] { orders.filter { $0.status == .delivered } }

    private func simulateProgress(of id: UUID) {
        Task { [weak self] in
            for status in OrderStatus.allCases.dropFirst() {
                guard let interval = self?.stepInterval else { return }
                try? await Task.sleep(for: interval)
                guard let self, let index = self.orders.firstIndex(where: { $0.id == id }) else { return }
                self.orders[index].status = status
            }
        }
    }
}
