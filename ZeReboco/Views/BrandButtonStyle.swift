import SwiftUI

/// Componentes da marca com Liquid Glass (iOS 26). Em versões anteriores do iOS,
/// cai para o visual equivalente do iOS 18. Veja docs/DESIGN.md.
extension View {
    /// Botão principal: vidro proeminente amarelo no iOS 26, `.borderedProminent` antes.
    /// Texto em roxo escuro: branco sobre o amarelo não dá leitura.
    @ViewBuilder
    func brandProminentButton() -> some View {
        if #available(iOS 26.0, *) {
            font(.inter(.headline, .semibold))
                .buttonStyle(.glassProminent)
                .controlSize(.large)
                .tint(.brandYellow)
                .modifier(BrandButtonLabel())
        } else {
            font(.inter(.headline, .semibold))
                .buttonStyle(.borderedProminent)
                .controlSize(.large)
                .tint(.brandYellow)
                .modifier(BrandButtonLabel())
        }
    }

    /// Fundo de barras fixas no rodapé. No iOS 26 não há fundo: o botão de vidro flutua sobre o conteúdo.
    @ViewBuilder
    func bottomBarBackground() -> some View {
        if #available(iOS 26.0, *) {
            self
        } else {
            background(.bar)
        }
    }

    /// Cápsula de vidro interativo (seletor de quantidade).
    @ViewBuilder
    func glassCapsule() -> some View {
        if #available(iOS 26.0, *) {
            glassEffect(.regular.interactive(), in: .capsule)
        } else {
            background(Color(.secondarySystemFill), in: Capsule())
        }
    }

    /// Cartão de destaque: vidro tingido com o roxo escuro (texto branco legível) no iOS 26.
    @ViewBuilder
    func brandGlassCard() -> some View {
        let shape = RoundedRectangle(cornerRadius: Radius.card, style: .continuous)
        if #available(iOS 26.0, *) {
            glassEffect(.regular.tint(.brandDeep), in: shape)
        } else {
            background(Color.brandDeep, in: shape)
        }
    }

    /// No iOS 26, a barra de abas encolhe ao rolar para baixo.
    @ViewBuilder
    func minimizeTabBarOnScroll() -> some View {
        if #available(iOS 26.0, *) {
            tabBarMinimizeBehavior(.onScrollDown)
        } else {
            self
        }
    }
}

/// Texto do botão principal: roxo escuro sobre o amarelo e cinza quando o botão está desligado
/// (o vidro fica cinza, e o roxo sumiria no modo escuro).
private struct BrandButtonLabel: ViewModifier {
    @Environment(\.isEnabled) private var isEnabled

    func body(content: Content) -> some View {
        let color = isEnabled ? Color.brandDeep : Color.secondary
        content
            .foregroundStyle(color)
            .progressViewStyle(BrandButtonSpinner(color: color))
    }
}

/// Spinner na cor do texto: sem isto ele herda o amarelo do botão e some no cinza.
private struct BrandButtonSpinner: ProgressViewStyle {
    let color: Color

    func makeBody(configuration: Configuration) -> some View {
        ProgressView(configuration)
            .progressViewStyle(.circular)
            .tint(color)
    }
}
