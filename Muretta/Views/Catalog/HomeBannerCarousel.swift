import SwiftUI

/// Carrossel de banners da Início, quase 16:9, com paginação por pontos e troca automática.
/// Por enquanto os banners são desenhados no app; depois podem vir da API com imagem.
struct HomeBannerCarousel: View {
    struct Slide: Identifiable, Hashable {
        enum Style: Hashable { case ink, success, brand }
        let id: String
        var kicker: String
        var title: String
        var subtitle: String
        var symbol: String? = nil
        var category: Category? = nil
        var style: Style
    }

    let slides: [Slide]
    @State private var current: String?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    /// "Quase 16:9": um pouco mais baixo, para caber mais da tela abaixo. Com texto grande, mais alto.
    private var aspect: CGFloat {
        if dynamicTypeSize.isAccessibilitySize { return 1.1 }
        return dynamicTypeSize.isLarge ? 1.5 : 16 / 8.5
    }

    var body: some View {
        VStack(spacing: Spacing.sm) {
            ScrollView(.horizontal, showsIndicators: false) {
                LazyHStack(spacing: Spacing.sm) {
                    ForEach(slides) { slide in
                        BannerCard(slide: slide)
                            .floatingBarTypeSize()
                            .aspectRatio(aspect, contentMode: .fit)
                            .containerRelativeFrame(.horizontal)
                            .id(slide.id)
                    }
                }
                .scrollTargetLayout()
            }
            .scrollTargetBehavior(.viewAligned)
            .scrollPosition(id: $current)
            .contentMargins(.horizontal, Spacing.md, for: .scrollContent)

            HStack(spacing: 6) {
                ForEach(slides) { slide in
                    Capsule()
                        .fill(slide.id == (current ?? slides.first?.id) ? Color.primary : Color.secondary.opacity(0.35))
                        .frame(width: slide.id == (current ?? slides.first?.id) ? 16 : 6, height: 6)
                }
            }
            .animation(.snappy, value: current)
            .accessibilityHidden(true)
        }
        .task(id: current) {
            // Troca sozinho a cada 5 s; tocar/arrastar reinicia a contagem.
            // Parado com "Reduzir movimento" ou no Modo de Pouca Energia (celular simples, bateria fraca).
            // Com texto grande também: quem lê com calma não perde o banner no meio.
            guard !reduceMotion, !dynamicTypeSize.isLarge, !ProcessInfo.processInfo.isLowPowerModeEnabled, slides.count > 1 else { return }
            try? await Task.sleep(for: .seconds(5))
            guard !Task.isCancelled else { return }
            let index = slides.firstIndex { $0.id == current } ?? 0
            withAnimation(.smooth) { current = slides[(index + 1) % slides.count].id }
        }
    }
}

private struct BannerCard: View {
    let slide: HomeBannerCarousel.Slide
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private var background: LinearGradient {
        switch slide.style {
        case .ink:
            LinearGradient(colors: [.brandDeep, Color(red: 0.11, green: 0.04, blue: 0.19)], startPoint: .topLeading, endPoint: .bottomTrailing)
        case .success:
            LinearGradient(colors: [Color(red: 0.08, green: 0.49, blue: 0.29), Color(red: 0.04, green: 0.33, blue: 0.20)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
        case .brand:
            LinearGradient(colors: [.brandYellow, Color(red: 1.0, green: 0.77, blue: 0.24)], startPoint: .topLeading, endPoint: .bottomTrailing)
        }
    }

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            background
            // Com texto grande o desenho sai: o texto ocupa o banner inteiro e passaria por cima dele.
            if dynamicTypeSize.isLarge {
                EmptyView()
            } else if let category = slide.category {
                Image(category.imageName)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 130, height: 130)
                    .rotationEffect(.degrees(-12))
                    .offset(x: 18, y: 14)
                    .accessibilityHidden(true)
            } else if let symbol = slide.symbol {
                PhIcon(symbol, size: 96, fixedSize: true)
                    .foregroundStyle(slide.style == .ink ? Color.brandYellow : .white.opacity(0.25))
                    .rotationEffect(.degrees(-12))
                    .offset(x: 10, y: 10)
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(slide.kicker)
                    .font(.inter(.footnote, .semibold))
                Text(slide.title)
                    .font(.brand(.title, .extraBold))
                    .lineLimit(3)
                    .minimumScaleFactor(0.6)
                Spacer(minLength: 0)
                Text(slide.subtitle)
                    .font(.inter(.footnote, .medium))
                    .lineLimit(3)
                    .minimumScaleFactor(0.8)
                    .frame(maxWidth: dynamicTypeSize.isLarge ? .infinity : 220, alignment: .leading)
            }
            .foregroundStyle(slide.style == .brand ? Color.brandDeep : .white)
            .padding(Spacing.md)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .clipShape(RoundedRectangle(cornerRadius: Radius.card, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

#Preview {
    HomeBannerCarousel(slides: [
        .init(id: "a", kicker: "Entrega em", title: "20–35 min", subtitle: "Pedindo agora, chega até 14:35", symbol: "bolt.fill", style: .ink),
        .init(id: "b", kicker: "Frete grátis", title: "Acima de R$ 99,00", subtitle: "A entrega é por nossa conta.", symbol: "shippingbox.fill", style: .success),
        .init(id: "c", kicker: "Para a sua obra", title: "Tintas", subtitle: "Tudo o que falta.", category: SampleData.categories[3], style: .brand),
    ])
}
