# Muretta

Delivery rápido de materiais de construção, especialmente itens pequenos. É um marketplace: várias lojas, um carrinho por loja. Feito pensando em quem faz a obra em casa por conta própria, inclusive idosos, com aparelho simples e internet fraca.

> Projeto em desenvolvimento. Os dados são de teste e ainda não há clientes.

## O que há neste repositório

| Pasta | O que é | Tecnologia |
| --- | --- | --- |
| `Muretta/`, `Muretta.xcodeproj` | App iOS | SwiftUI (iOS 18 ou mais novo) |
| [`android/`](android/README.md) | App Android nativo | Kotlin, Jetpack Compose, Material 3 |
| [`web/`](web/README.md) | Portal da loja | React, Vite, TypeScript |
| [`backend/`](backend/README.md) | API | Cloudflare Workers, D1, Durable Objects |
| [`docs/`](docs/DESIGN.md) | Design e instalação no iPhone | |

## No ar

- **API:** https://muretta-api.muretta.workers.dev
- **Portal da loja:** https://muretta-loja.pages.dev (ainda com dados simulados)

## Marca

- Nome: **Muretta**
- Cores: roxo `#6331B7` e amarelo `#FFD65A`
- Símbolo: tijolo com três rastros de velocidade
- Fontes: Bricolage Grotesque (destaques) e Inter (texto)

O iOS e o portal já usam essas cores. O Android ainda está no tema laranja antigo.

## Regra do projeto

Tudo precisa funcionar de graça, sem nenhum custo, até decisão em contrário.

## Como rodar

**iOS** (Mac com Xcode 16 ou mais novo):

1. Abra `Muretta.xcodeproj`.
2. Em *Signing & Capabilities*, escolha seu time (uma Apple ID gratuita basta).
3. Escolha um simulador de iPhone e rode (⌘R).

Sem Mac, cada PR é compilado no GitHub Actions, que gera um `.ipa` sem assinatura. Veja [como instalar no iPhone pelo Windows](docs/INSTALAR-NO-IPHONE.md).

**Android:** veja [`android/README.md`](android/README.md).

**Portal:**

```bash
cd web
npm ci
npm run dev
```

**API local:**

```bash
cd backend
npm ci
npm run db:migrate:local
npm run db:seed:local
npm run dev
```

Detalhes e o contrato da API estão em [`backend/README.md`](backend/README.md).

## Antes de abrir para clientes

- [ ] Desligar o login de teste da API (`npx wrangler secret delete ENVIRONMENT`, em `backend/`).
- [ ] Apagar a conta de teste criada pelos seeds.
- [ ] Criar uma chave de assinatura própria para o Android (a do repositório é só de teste).
