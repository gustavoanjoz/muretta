import SwiftUI
import UIKit

/// Ícone de categoria: a ilustração 3D do catálogo de assets (`categoria-<id>`)
/// colorida, sobre o quadrado neutro `Color.surface` (o laranja fica só na interface). Sem o asset, cai para o SF Symbol da categoria.
///
/// Os ícones foram gerados no Nano Banana 2 pelo Figma (ver docs/DESIGN.md).
/// Para trocar, basta substituir os PNGs mantendo os mesmos nomes.
struct CategoryIcon: View {
    let category: Category
    var size: CGFloat = 60

    private var shape: RoundedRectangle {
        RoundedRectangle(cornerRadius: size * 0.22, style: .continuous)
    }

    var body: some View {
        Group {
            if UIImage(named: category.imageName) != nil {
                shape
                    .fill(Color.surface)
                    .frame(width: size, height: size)
                    .overlay {
                        Image(category.imageName)
                            .resizable()
                            .interpolation(.high)
                            .scaledToFit()
                            .padding(size * 0.14)
                    }
            } else {
                ProductThumbnail(symbol: category.symbol, size: size)
            }
        }
        .accessibilityHidden(true)
    }
}

#Preview {
    HStack {
        ForEach(SampleData.categories.prefix(4)) { CategoryIcon(category: $0) }
    }
    .padding()
}
