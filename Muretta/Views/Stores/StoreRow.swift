import SwiftUI

/// Linha de loja na lista "Lojas perto de você": avatar, nome, bairro e distância, prazo e taxa.
struct StoreRow: View {
    let store: StoreInfo
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        HStack(spacing: Spacing.md) {
            StoreAvatar(store: store, size: 52)
                .saturation(store.isOpen ? 1 : 0)
            VStack(alignment: .leading, spacing: 2) {
                Text(store.name)
                    .font(.inter(.body, .semibold))
                    .foregroundStyle(.primary)
                    .lineLimit(dynamicTypeSize.isLarge ? nil : 1)
                    .multilineTextAlignment(.leading)
                if !store.placeLine.isEmpty {
                    Text(store.placeLine)
                        .font(.inter(.footnote))
                        .foregroundStyle(Color.muted)
                        .lineLimit(dynamicTypeSize.isLarge ? nil : 1)
                        .multilineTextAlignment(.leading)
                }
                StoreStatusLine(store: store)
            }
            Spacer(minLength: 0)
            PhIcon("chevron.right", size: 12).foregroundStyle(Color.muted)
        }
        .padding(.vertical, Spacing.xs)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
    }
}

/// "35 min · Entrega R$ 6,99", ou o motivo de não dar para pedir (fechada, não entrega aqui).
struct StoreStatusLine: View {
    let store: StoreInfo
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        Group {
            if !store.isOpen {
                Label("Fechada agora", ph: "clock", size: 13)
                    .foregroundStyle(Color.muted)
            } else if !store.deliversHere {
                Label("Não entrega no seu endereço", ph: "exclamationmark.circle", size: 13)
                    .foregroundStyle(Color.muted)
            } else {
                AdaptiveStack(spacing: Spacing.xs) {
                    Label(store.etaText, ph: "clock", size: 13)
                    if !dynamicTypeSize.isLarge { Text("·") }
                    Text(store.deliveryFeeCents == 0 ? "Entrega grátis" : "Entrega \(Money.format(cents: store.deliveryFeeCents))")
                        .foregroundStyle(store.deliveryFeeCents == 0 ? AnyShapeStyle(Color.success) : AnyShapeStyle(Color.muted))
                }
                .foregroundStyle(Color.muted)
            }
        }
        .font(.inter(.footnote, .medium))
        .labelStyle(.titleAndIcon)
    }
}
