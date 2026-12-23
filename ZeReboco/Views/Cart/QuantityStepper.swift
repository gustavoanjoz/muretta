import SwiftUI

/// Seletor de quantidade com botões de 44 pt e suporte a VoiceOver (ajustável com deslizar).
struct QuantityStepper: View {
    @Binding var quantity: Int
    var minimum = 1
    var maximum = CartStore.maxQuantityPerItem
    @ScaledMetric(relativeTo: .body) private var dynamicScale: CGFloat = 1

    /// 44 pt no tamanho comum; cresce com o texto até 60 pt.
    private var buttonSize: CGFloat { min(44 * dynamicScale, 60).rounded() }

    var body: some View {
        HStack(spacing: 0) {
            button(systemImage: quantity <= 1 && minimum == 0 ? "trash" : "minus",
                   label: quantity <= 1 && minimum == 0 ? "Remover" : "Diminuir") {
                quantity = max(minimum, quantity - 1)
            }
            .disabled(quantity <= minimum)

            Text("\(quantity)")
                .font(.inter(.body, .semibold).monospacedDigit())
                .frame(minWidth: 28)

            button(systemImage: "plus", label: "Aumentar") {
                quantity = min(maximum, quantity + 1)
            }
            .disabled(quantity >= maximum)
        }
        .glassCapsule()
        .sensoryFeedback(.selection, trigger: quantity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Quantidade")
        .accessibilityValue("\(quantity)")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: quantity = min(maximum, quantity + 1)
            case .decrement: quantity = max(minimum, quantity - 1)
            @unknown default: break
            }
        }
    }

    private func button(systemImage: String, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            PhIcon(systemImage, size: 20)
                .frame(width: max(44, buttonSize), height: max(44, buttonSize))
                .contentShape(Rectangle())
        }
        .buttonStyle(.borderless)
        .accessibilityLabel(label)
    }
}

#Preview {
    @Previewable @State var q = 1
    QuantityStepper(quantity: $q)
}
