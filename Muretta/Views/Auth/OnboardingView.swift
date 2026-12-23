import SwiftUI

/// Abertura do app no primeiro uso, no conceito dos apps de banco modernos:
/// frases grandes em maiúsculas sobre fundo escuro com gradiente, barrinhas de progresso no topo
/// (passam sozinhas) e, embaixo, "Entrar" e "Criar conta" lado a lado.
struct OnboardingView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @State private var page = 0
    @State private var destination: Destination?

    private enum Destination: Identifiable {
        case login, signUp
        var id: Self { self }
    }

    private struct Slide {
        let title: String
        let subtitle: String
        let symbol: String
    }

    private let slides = [
        Slide(title: "Material de obra na sua porta em minutos", subtitle: "Do parafuso à tinta, sem sair da obra.", symbol: "bolt.car.fill"),
        Slide(title: "Acompanhe a entrega ao vivo", subtitle: "Você sabe a hora que chega e quem vai entregar.", symbol: "clock.badge.checkmark.fill"),
        Slide(title: "Pague na entrega", subtitle: "Pix, cartão ou dinheiro, direto com o entregador.", symbol: "qrcode"),
    ]

    var body: some View {
        ZStack {
            background

            VStack(alignment: .leading, spacing: Spacing.lg) {
                progressBars
                HStack {
                    // Logo: Bricolage ExtraBold inclinada 8° (a fonte não tem itálico).
                    Text("Muretta")
                        .font(.brand(.headline, .extraBold))
                        .transformEffect(CGAffineTransform(a: 1, b: 0, c: -0.1405, d: 1, tx: 0, ty: 0))
                    Spacer()
                    Button("Agora não") { dismiss() }
                        .font(.inter(.subheadline, .semibold))
                        .frame(minHeight: 44)
                }
                .foregroundStyle(.white)
                .floatingBarTypeSize()

                Text(slides[page].title.uppercased())
                    .font(.brand(.largeTitle, .extraBold))
                    .foregroundStyle(.white)
                    .minimumScaleFactor(0.5)
                    .id(page)
                    .transition(.opacity.combined(with: .move(edge: .bottom)))
                Text(slides[page].subtitle)
                    .font(.inter(.body, .medium))
                    .foregroundStyle(.white.opacity(0.9))

                Spacer(minLength: 0)

                // Com texto grande não sobra lugar para o desenho: a frase vem primeiro.
                if !dynamicTypeSize.isLarge { HStack {
                    Spacer()
                    Circle()
                        .fill(.white.opacity(0.08))
                        .frame(width: 220, height: 220)
                        .overlay {
                            PhIcon(slides[page].symbol, size: 110, fixedSize: true)
                                .foregroundStyle(Color.brandYellow)
                        }
                        .id("icon\(page)")
                        .transition(.scale.combined(with: .opacity))
                    Spacer()
                } }

                Spacer(minLength: 0)

                AdaptiveStack {
                    Button { destination = .login } label: {
                        Text("Entrar")
                            .font(.inter(.body, .semibold))
                            .frame(maxWidth: .infinity, minHeight: 52)
                            .foregroundStyle(.white)
                            .background(.white.opacity(0.14), in: Capsule())
                    }
                    Button { destination = .signUp } label: {
                        Text("Criar conta")
                            .font(.inter(.body, .semibold))
                            .frame(maxWidth: .infinity, minHeight: 52)
                            .foregroundStyle(Color.brandDeep)
                            .background(Color.brandYellow, in: Capsule())
                    }
                }
                .buttonStyle(.plain)
                .floatingBarTypeSize()
            }
            .padding(Spacing.md)
        }
        .environment(\.colorScheme, .dark)
        .contentShape(Rectangle())
        .onTapGesture { advance() }
        .task(id: autoAdvances) {
            while autoAdvances, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(6))
                guard !Task.isCancelled else { return }
                advance()
            }
        }
        .fullScreenCover(item: $destination) { destination in
            WelcomeView(startWithSignUp: destination == .signUp)
                .onDisappear { dismissIfSignedIn() }
        }
    }

    @Environment(AuthStore.self) private var auth

    private func dismissIfSignedIn() {
        if auth.isSignedIn { dismiss() }
    }

    /// Passa sozinho só para quem não pediu outra coisa: com texto grande, VoiceOver ou
    /// "Reduzir Movimento", a pessoa troca de frase no toque, no tempo dela.
    private var autoAdvances: Bool { !reduceMotion && !voiceOver && !dynamicTypeSize.isLarge }

    private func advance() {
        withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.35)) { page = (page + 1) % slides.count }
    }

    private var background: some View {
        ZStack {
            Color.black
            RadialGradient(colors: [Color.brand.opacity(0.85), .clear], center: .bottomTrailing, startRadius: 20, endRadius: 520)
            RadialGradient(colors: [Color.brand.opacity(0.35), .clear], center: .topLeading, startRadius: 10, endRadius: 380)
        }
        .ignoresSafeArea()
    }

    private var progressBars: some View {
        HStack(spacing: Spacing.xs) {
            ForEach(slides.indices, id: \.self) { index in
                Capsule()
                    .fill(.white.opacity(index <= page ? 0.9 : 0.25))
                    .frame(height: 3)
            }
        }
        .accessibilityHidden(true)
    }
}
