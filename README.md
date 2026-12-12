# Zé Reboco

App de delivery rápido de materiais de construção (itens pequenos), começando pelo iOS nativo em SwiftUI.

- Cor principal: `#FF4500`
- Regra do projeto: 100% gratuito, sem custos (backend futuro na Cloudflare, plano free).

## Roadmap (um PR por lote)

1. Base do projeto Xcode, tema laranja e navegação por abas
2. Catálogo por categoria e tela de produto (dados de exemplo)
3. Busca
4. Carrinho
5. Checkout e acompanhamento do pedido
6. Endereço e conta
7. Integração com o backend na Cloudflare

## Como rodar

Requer **Xcode 16 ou mais novo** (o projeto usa pastas sincronizadas) e iOS 18+ no simulador.

1. Abra `ZeReboco.xcodeproj`.
2. Em *Signing & Capabilities*, escolha seu time (uma Apple ID gratuita basta para o simulador).
3. Escolha um simulador de iPhone e rode (⌘R).

Arquivos novos colocados em `ZeReboco/` entram no projeto automaticamente.
