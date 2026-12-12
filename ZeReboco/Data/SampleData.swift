import Foundation

/// Dados de exemplo. SUPOSIÇÃO: preços e produtos são fictícios, só para a demo.
/// No futuro virão do backend na Cloudflare.
enum SampleData {
    static let storeName = "Depósito Parceiro (exemplo)"
    static let deliveryETA = "20–35 min"
    static let deliveryFeeCents = 699
    static let freeDeliveryFromCents = 15000

    static let categories: [Category] = [
        Category(id: "ferramentas", name: "Ferramentas", symbol: "hammer.fill"),
        Category(id: "eletrica", name: "Elétrica", symbol: "bolt.fill"),
        Category(id: "hidraulica", name: "Hidráulica", symbol: "drop.fill"),
        Category(id: "pintura", name: "Pintura", symbol: "paintbrush.fill"),
        Category(id: "fixacao", name: "Fixação", symbol: "screwdriver.fill"),
        Category(id: "basico", name: "Básico", symbol: "shippingbox.fill"),
        Category(id: "epi", name: "EPI", symbol: "hand.raised.fill"),
        Category(id: "iluminacao", name: "Iluminação", symbol: "lightbulb.fill"),
    ]

    static let products: [Product] = [
        // Ferramentas
        Product(id: "p1", name: "Martelo unha 27mm", detail: "Cabo de madeira, cabeça forjada.", unit: "un", priceCents: 3990, categoryID: "ferramentas", symbol: "hammer.fill", isFeatured: true),
        Product(id: "p2", name: "Trena 5m", detail: "Fita de aço com trava e clipe para cinto.", unit: "un", priceCents: 2490, categoryID: "ferramentas", symbol: "ruler.fill"),
        Product(id: "p3", name: "Jogo de chaves de fenda e Phillips", detail: "6 peças, ponta imantada.", unit: "jogo", priceCents: 3250, categoryID: "ferramentas", symbol: "screwdriver.fill"),
        Product(id: "p4", name: "Chave ajustável 10\"", detail: "Abertura até 30mm.", unit: "un", priceCents: 4500, categoryID: "ferramentas", symbol: "wrench.fill"),
        // Elétrica
        Product(id: "p5", name: "Fita isolante 20m", detail: "Antichama, 19mm de largura.", unit: "rolo", priceCents: 890, categoryID: "eletrica", symbol: "bolt.fill", isFeatured: true),
        Product(id: "p6", name: "Tomada 2P+T 10A", detail: "Padrão brasileiro, com placa 4x2.", unit: "un", priceCents: 1490, categoryID: "eletrica", symbol: "powerplug.fill"),
        Product(id: "p7", name: "Cabo flexível 2,5mm", detail: "Vendido por metro, 750V.", unit: "m", priceCents: 320, categoryID: "eletrica", symbol: "cable.connector"),
        Product(id: "p8", name: "Disjuntor 20A", detail: "Unipolar, curva C.", unit: "un", priceCents: 1990, categoryID: "eletrica", symbol: "switch.2"),
        // Hidráulica
        Product(id: "p9", name: "Fita veda-rosca 18mm x 25m", detail: "Para conexões roscáveis.", unit: "rolo", priceCents: 650, categoryID: "hidraulica", symbol: "drop.fill", isFeatured: true),
        Product(id: "p10", name: "Joelho PVC 25mm 90°", detail: "Soldável, água fria.", unit: "un", priceCents: 190, categoryID: "hidraulica", symbol: "arrow.turn.down.right"),
        Product(id: "p11", name: "Cola para PVC 75g", detail: "Adesivo plástico para tubos e conexões.", unit: "un", priceCents: 1290, categoryID: "hidraulica", symbol: "drop.triangle.fill"),
        Product(id: "p12", name: "Sifão sanfonado universal", detail: "Para pia e tanque.", unit: "un", priceCents: 1690, categoryID: "hidraulica", symbol: "water.waves"),
        // Pintura
        Product(id: "p13", name: "Rolo de lã 23cm", detail: "Com cabo, para paredes e tetos.", unit: "un", priceCents: 2290, categoryID: "pintura", symbol: "paintbrush.pointed.fill"),
        Product(id: "p14", name: "Fita crepe 48mm x 50m", detail: "Para pintura e mascaramento.", unit: "rolo", priceCents: 1190, categoryID: "pintura", symbol: "paintbrush.fill", isFeatured: true),
        Product(id: "p15", name: "Lixa d'água grão 220", detail: "Folha 225 x 275mm.", unit: "folha", priceCents: 250, categoryID: "pintura", symbol: "square.fill"),
        Product(id: "p16", name: "Massa corrida 1,5kg", detail: "PVA, para interiores.", unit: "galão", priceCents: 1890, categoryID: "pintura", symbol: "paintpalette.fill"),
        // Fixação
        Product(id: "p17", name: "Bucha 6mm com parafuso", detail: "Pacote com 10 conjuntos.", unit: "pct", priceCents: 790, categoryID: "fixacao", symbol: "screwdriver.fill", isFeatured: true),
        Product(id: "p18", name: "Prego 17x27", detail: "Com cabeça, pacote 500g.", unit: "pct", priceCents: 990, categoryID: "fixacao", symbol: "pin.fill"),
        Product(id: "p19", name: "Silicone incolor 280g", detail: "Vedação multiuso.", unit: "tubo", priceCents: 2190, categoryID: "fixacao", symbol: "drop.halffull"),
        // Básico
        Product(id: "p20", name: "Argamassa AC-I 5kg", detail: "Saco pequeno para reparos.", unit: "saco", priceCents: 1490, categoryID: "basico", symbol: "shippingbox.fill"),
        Product(id: "p21", name: "Cimento 5kg", detail: "Saco pequeno, CP II.", unit: "saco", priceCents: 1290, categoryID: "basico", symbol: "cube.fill"),
        Product(id: "p22", name: "Rejunte flexível 1kg", detail: "Cor cinza platina.", unit: "un", priceCents: 1350, categoryID: "basico", symbol: "square.grid.3x3.fill"),
        // EPI
        Product(id: "p23", name: "Luva de proteção", detail: "Nitrílica, tamanho G.", unit: "par", priceCents: 990, categoryID: "epi", symbol: "hand.raised.fill"),
        Product(id: "p24", name: "Óculos de proteção", detail: "Lente incolor antiembaçante.", unit: "un", priceCents: 1590, categoryID: "epi", symbol: "eyeglasses"),
        // Iluminação
        Product(id: "p25", name: "Lâmpada LED 9W", detail: "Bivolt, luz branca 6500K.", unit: "un", priceCents: 990, categoryID: "iluminacao", symbol: "lightbulb.fill", isFeatured: true),
        Product(id: "p26", name: "Plafon LED 18W", detail: "Sobrepor, quadrado.", unit: "un", priceCents: 3490, categoryID: "iluminacao", symbol: "light.recessed.fill"),
    ]

    static func products(in category: Category) -> [Product] {
        products.filter { $0.categoryID == category.id }
    }

    static func category(for product: Product) -> Category? {
        categories.first { $0.id == product.categoryID }
    }

    static var featured: [Product] { products.filter(\.isFeatured) }
}

extension SampleData {
    /// Busca simples, sem diferenciar maiúsculas nem acentos ("eletrica" acha "Elétrica").
    /// Procura no nome, na descrição e no nome da categoria. Todas as palavras precisam bater.
    static func search(_ query: String) -> [Product] {
        let terms = query
            .split(whereSeparator: \.isWhitespace)
            .map { $0.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: .init(identifier: "pt_BR")) }
        guard !terms.isEmpty else { return [] }

        return products.filter { product in
            let haystack = [product.name, product.detail, category(for: product)?.name ?? ""]
                .joined(separator: " ")
                .folding(options: [.caseInsensitive, .diacriticInsensitive], locale: .init(identifier: "pt_BR"))
            return terms.allSatisfy { haystack.contains($0) }
        }
    }

    /// Sugestões mostradas antes de digitar.
    static let searchSuggestions = ["fita", "parafuso", "cimento", "lâmpada", "PVC", "luva"]
}
