import SwiftUI

/// Imagem provisória do produto: um SF Symbol sobre fundo laranja claro.
/// SUPOSIÇÃO: troca por foto real quando o backend tiver imagens.
struct ProductThumbnail: View {
    let symbol: String
    var size: CGFloat = 56

    var body: some View {
        RoundedRectangle(cornerRadius: size * 0.22, style: .continuous)
            .fill(Color.brand.opacity(0.12))
            .frame(width: size, height: size)
            .overlay {
                Image(systemName: symbol)
                    .font(.system(size: size * 0.42, weight: .semibold))
                    .foregroundStyle(Color.brand)
            }
            .accessibilityHidden(true)
    }
}

#Preview {
    ProductThumbnail(symbol: "hammer.fill", size: 120)
}
