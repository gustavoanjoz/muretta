import XCTest

/// Fotografa as telas principais em vários tamanhos de texto e roda a auditoria de acessibilidade da Apple
/// (contraste, texto cortado, texto que não cresce, alvo de toque). Roda no simulador, pelo GitHub Actions
/// (job "telas" em .github/workflows/ios-build.yml). Não faz pedido nem cria conta.
///
/// "Texto em Negrito" e "Aumentar Contraste" são do aparelho inteiro: quem liga é o workflow.
/// As fotos vão para a pasta TELAS_DIR.
final class TelasUITests: XCTestCase {
    private var app: XCUIApplication!
    private var prefix = ""

    override func setUp() {
        continueAfterFailure = true
    }

    func testTamanhoPadrao() throws { try percorrer("padrao", tamanho: "UICTContentSizeCategoryL") }
    func testTextoGrande() throws { try percorrer("grande", tamanho: "UICTContentSizeCategoryXXXL") }
    func testMaiorTamanho() throws { try percorrer("maximo", tamanho: "UICTContentSizeCategoryAccessibilityXXXL") }

    func testAbertura() throws {
        for (nome, tamanho) in [("padrao", "UICTContentSizeCategoryL"), ("maximo", "UICTContentSizeCategoryAccessibilityXXXL")] {
            prefix = nome
            abrir(tamanho: tamanho, abertura: true)
            foto("00-abertura")
        }
    }

    private func abrir(tamanho: String, abertura: Bool = false) {
        app = XCUIApplication()
        app.launchArguments = ["-UIPreferredContentSizeCategoryName", tamanho, "-AppleLanguages", "(pt-BR)", "-AppleLocale", "pt_BR"]
        if !abertura {
            app.launchArguments += ["-onboarding.askedLogin", "YES", "-onboarding.askedAddress", "YES"]
        }
        app.launch()
        sleep(6)
    }

    private func percorrer(_ nome: String, tamanho: String) throws {
        prefix = nome
        abrir(tamanho: tamanho)
        foto("01-inicio")
        try auditar("inicio")
        app.swipeUp()
        foto("02-inicio-meio")
        app.swipeUp()
        app.swipeUp()
        foto("03-inicio-fim")

        aba(3)
        foto("04-busca")
        let campo = app.searchFields.firstMatch
        if campo.waitForExistence(timeout: 5) {
            campo.tap()
            campo.typeText("tinta\n")
            sleep(4)
            foto("05-resultados")
            let produto = app.collectionViews.buttons.firstMatch
            if produto.waitForExistence(timeout: 5) {
                produto.tap()
                sleep(3)
                foto("06-produto")
                try auditar("produto")
                let adicionar = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Adicionar'")).firstMatch
                if adicionar.exists { adicionar.tap() }
                sleep(1)
                foto("07-adicionado")
                app.navigationBars.buttons.firstMatch.tap()
                sleep(5)
            }
        }

        // Recomeça pelo carrinho (o que foi adicionado fica guardado).
        app.terminate()
        abrir(tamanho: tamanho)
        aba(1)
        foto("08-carrinho")
        try auditar("carrinho")
        let finalizar = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Finalizar'")).firstMatch
        if finalizar.waitForExistence(timeout: 3) {
            finalizar.tap()
            sleep(3)
            foto("09-finalizar")
            app.swipeUp()
            foto("10-finalizar-fim")
            try auditar("finalizar")
            app.buttons["Cancelar"].firstMatch.tap()
            sleep(1)
        }
        aba(2)
        foto("11-pedidos")
        aba(0)
        let conta = app.buttons["Sua conta"].firstMatch
        if conta.waitForExistence(timeout: 3) {
            conta.tap()
            sleep(2)
            foto("12-conta")
            try auditar("conta")
        }
    }

    private func aba(_ index: Int) {
        let titulo = ["Início", "Carrinho", "Pedidos", "Busca"][index]
        let botao = app.tabBars.buttons[titulo].firstMatch
        if botao.waitForExistence(timeout: 4) { botao.tap() } else { app.buttons[titulo].firstMatch.tap() }
        sleep(2)
    }

    private func foto(_ nome: String) {
        let dir = ProcessInfo.processInfo.environment["TELAS_DIR"] ?? NSTemporaryDirectory()
        let url = URL(fileURLWithPath: dir).appendingPathComponent("\(prefix)-\(nome).png")
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: url)
    }

    /// Só relata (linhas "AUDITORIA" no log): a auditoria da Apple também aponta fotos e controles do sistema.
    private func auditar(_ tela: String) throws {
        try app.performAccessibilityAudit(for: [.contrast, .textClipped, .hitRegion, .dynamicType]) { issue in
            print("AUDITORIA \(self.prefix) \(tela): \(issue.compactDescription) | \(issue.element?.label ?? "-")")
            return true
        }
    }
}
