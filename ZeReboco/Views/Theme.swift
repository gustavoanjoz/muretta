import SwiftUI

/// Tokens de design do Zé Reboco. Veja docs/DESIGN.md.
///
/// Cores (geradas pelo Xcode a partir do Assets.xcassets):
/// - `Color.brand` (#FF4500): ícones, tint de controles e botões com texto em negrito.
///   Branco sobre ele dá 3,4:1, então só serve para texto grande ou em negrito.
/// - `Color.brandText` (#C73600 claro / #FF6A33 escuro): texto laranja sobre fundo do sistema (≥ 4,5:1).
/// - `Color.brandDeep` (#C73600): fundo de faixas com texto branco comum (5,3:1).
enum Spacing {
    static let xs: CGFloat = 4
    static let sm: CGFloat = 8
    static let md: CGFloat = 16
    static let lg: CGFloat = 24
    static let xl: CGFloat = 32
}

enum Radius {
    static let card: CGFloat = 16
}
