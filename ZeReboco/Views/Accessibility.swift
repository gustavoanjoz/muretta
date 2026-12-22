import SwiftUI
import UIKit

/// Apoio às opções de acessibilidade do iPhone (veja "Acessibilidade" em docs/DESIGN.md):
/// Tamanho do Texto, Texto em Negrito e Aumentar Contraste.
extension DynamicTypeSize {
    /// Texto grande (os dois últimos tamanhos comuns e todos os de acessibilidade):
    /// linhas lado a lado passam a ficar uma embaixo da outra.
    var isLarge: Bool { self >= .xxLarge }
}

/// Quanto ícones e molduras podem crescer com o texto. Sem limite, no maior tamanho o ícone
/// triplica e tira o lugar do texto, que é o que a pessoa precisa ler.
enum IconScale {
    static let maximum: CGFloat = 1.8
    static func capped(_ scale: CGFloat) -> CGFloat { min(scale, maximum) }
}

/// Linha que vira coluna quando o texto está grande.
struct AdaptiveStack<Content: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    private let spacing: CGFloat
    private let content: Content

    init(spacing: CGFloat = Spacing.sm, @ViewBuilder content: () -> Content) {
        self.spacing = spacing
        self.content = content()
    }

    var body: some View {
        let layout = dynamicTypeSize.isLarge
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: spacing))
            : AnyLayout(HStackLayout(spacing: spacing))
        layout { content }
    }
}

/// Contorno que só aparece com "Aumentar Contraste": cartões e campos deixam de depender
/// da diferença sutil entre o branco e o cinza do fundo.
private struct HighContrastBorder: ViewModifier {
    @Environment(\.colorSchemeContrast) private var contrast
    let cornerRadius: CGFloat

    func body(content: Content) -> some View {
        content.overlay {
            if contrast == .increased {
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(Color.muted, lineWidth: 1)
                    .allowsHitTesting(false)
            }
        }
    }
}

/// Recria a tela quando a pessoa liga ou desliga "Texto em Negrito" com o app aberto:
/// Inter e Bricolage são escolhidas por arquivo (`Font.inter`), não pelo peso do sistema.
private struct BoldTextRefresh: ViewModifier {
    @Environment(\.legibilityWeight) private var legibilityWeight

    func body(content: Content) -> some View {
        content.id(legibilityWeight == .bold)
    }
}

/// "Rótulo ... valor" das listas, com o valor no cinza do app (o do iOS é claro demais).
/// Com texto grande, o valor vai para baixo do rótulo se não couber ao lado.
struct MutedLabeledContentStyle: LabeledContentStyle {
    func makeBody(configuration: Configuration) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: Spacing.sm) {
                configuration.label
                Spacer(minLength: Spacing.sm)
                configuration.content.foregroundStyle(Color.muted)
            }
            VStack(alignment: .leading, spacing: Spacing.xs) {
                configuration.label
                configuration.content.foregroundStyle(Color.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .combine)
    }
}

/// Título de seção no cinza do app: `Section(muted: "Itens") { ... }`.
extension Section where Parent == MutedSectionHeader, Content: View, Footer == EmptyView {
    init(muted title: String, @ViewBuilder content: () -> Content) {
        self.init(content: content, header: { MutedSectionHeader(title: title) })
    }
}

struct MutedSectionHeader: View {
    let title: String

    var body: some View {
        Text(title).foregroundStyle(Color.muted)
    }
}

/// Fundo das barras fixas do rodapé. No iOS 26 o botão de vidro flutua sobre o conteúdo; com texto
/// grande ou "Aumentar Contraste" a barra ganha fundo, senão o texto de trás atrapalha a leitura.
struct BottomBarBackground: ViewModifier {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.colorSchemeContrast) private var contrast

    private var floats: Bool {
        guard #available(iOS 26.0, *) else { return false }
        return !dynamicTypeSize.isLarge && contrast == .standard
    }

    func body(content: Content) -> some View {
        content.background {
            if !floats { Color.canvas.ignoresSafeArea(edges: .bottom) }
        }
    }
}

/// Seletor lado a lado no tamanho comum; menu nos tamanhos de acessibilidade,
/// porque o texto do seletor segmentado do iOS não cresce.
private struct AdaptiveSegmentedPicker: ViewModifier {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    func body(content: Content) -> some View {
        if dynamicTypeSize.isAccessibilitySize {
            content.pickerStyle(.menu)
        } else {
            content.pickerStyle(.segmented)
        }
    }
}

extension View {
    func highContrastBorder(cornerRadius: CGFloat) -> some View {
        modifier(HighContrastBorder(cornerRadius: cornerRadius))
    }

    func refreshesOnBoldText() -> some View { modifier(BoldTextRefresh()) }

    func adaptiveSegmentedStyle() -> some View { modifier(AdaptiveSegmentedPicker()) }

    /// Barras fixas e avisos por cima do conteúdo: crescem até um limite, como as barras do iOS,
    /// para não tapar a tela.
    func floatingBarTypeSize() -> some View { dynamicTypeSize(...DynamicTypeSize.accessibility2) }
}
