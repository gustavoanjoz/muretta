import SwiftUI

struct AddressRow: View {
    let address: Address
    var isSelected = false

    var body: some View {
        HStack(spacing: Spacing.md) {
            PhIcon(address.symbol, size: 24)
                .foregroundStyle(Color.muted)
                .frame(minWidth: 28)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(address.label).font(.inter(.headline, .semibold))
                Text(address.firstLine).font(.inter(.subheadline))
                if !address.secondLine.isEmpty {
                    Text(address.secondLine).font(.inter(.footnote)).foregroundStyle(Color.muted)
                }
                if !address.reference.isEmpty {
                    Text("Ref.: \(address.reference)").font(.inter(.footnote)).foregroundStyle(Color.muted)
                }
                if !address.recipientName.isEmpty {
                    Label("Recebe: \(address.recipientName)", ph: "person.fill")
                        .font(.inter(.footnote))
                        .foregroundStyle(Color.muted)
                }
            }
            Spacer(minLength: 0)
            if isSelected {
                PhIcon("checkmark", size: 20)
                    .foregroundStyle(Color.brandText)
                    .accessibilityHidden(true)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}
