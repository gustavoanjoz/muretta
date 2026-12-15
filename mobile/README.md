# Zé Reboco em React Native

Versão do app em React Native (Expo), separada do app SwiftUI da raiz do repositório,
para testar no Android e no iPhone com o mesmo código. O app SwiftUI continua intacto.

## Como rodar

```bash
cd mobile
npm ci
npx expo start        # abre no navegador com "w" (prévia rápida, sem celular)
npm run typecheck
```

O app usa módulos nativos (abas nativas, fontes), então no celular ele roda pelo APK
gerado na nuvem, não pelo Expo Go.

## Builds (grátis)

- **Android**: `.github/workflows/android-build.yml` compila o APK no GitHub Actions a cada push
  em `mobile/`. O arquivo fica no artefato `ZeReboco-android-apk` e na pré-release
  **android-teste** (aba Releases do repositório), para baixar direto pelo celular.
  Assinado com a chave de testes: instala no celular, não vai para a Play Store.
- **iPhone**: `.github/workflows/ios-rn-build.yml` compila no Mac do GitHub (macos-26) e gera um `.ipa`
  sem assinatura no artefato `ZeReboco-RN-ipa`. Instala com o Sideloadly e o Apple ID grátis (vale 7 dias),
  igual ao app SwiftUI.

## Decisões do lote 1

- Expo SDK 58 + expo-router (rotas em `src/app`), TypeScript.
- Abas nativas (`expo-router/unstable-native-tabs`): Liquid Glass no iOS 26, barra de navegação do M3 no Android.
  Início, Carrinho, Pedidos e Busca (a Busca tem papel de busca: fica separada no iOS 26).
- Conta fica fora das abas, aberta pelo botão de usuário no topo da Início (igual ao SwiftUI).
- Tema: segue o celular, com escolha em Conta > Aparência (Automático/Claro/Escuro), guardada no aparelho
  e aplicada com `Appearance.setColorScheme`, para as partes nativas trocarem junto.
- Cores em `src/theme/colors.ts` (60-30-10, laranja só como acento, verde sucesso, vermelho erro),
  copiando os neutros do iOS.
- Fontes: Bricolage Grotesque (`<AppText font="brand">`) e Inter (padrão), em `assets/fonts`.
- Ícones Phosphor (`phosphor-react-native`), importados um a um em `src/components/icons.ts`.
  Nas abas, os mesmos ícones exportados como PNG (`assets/tabs`), porque a barra nativa pede imagem.
- Ícones 3D das categorias em `assets/categorias` (os mesmos do app SwiftUI).
- Identificadores: Android `com.zereboco.app`; iOS `com.zereboco.app.rn`, para conviver com o app SwiftUI
  no mesmo iPhone.
- Ícone do app provisório: "ZB" branco em Bricolage sobre o laranja.

## Android: Material Design 3 (pedido do Gustavo, 14/12/2026)

No Android o app segue o **Material Design 3 comum** (o M3 Expressive só se algum caso pedir).
O iPhone continua no padrão da Apple. A diferença fica no tema, não nas telas:

- Cores (`src/theme/colors.ts`): superfícies do esquema Neutral do Material Color Utilities com a
  semente #FF4500 (quase cinza, mantém o 60-30-10); `brandText` = primary do esquema Fidelity (#AD2C00
  claro / #FFB5A0 escuro). Sem o gradiente de fundo, que não é do M3.
- Barra de navegação M3: fundo surfaceContainer, indicador em pílula laranja bem claro, ícone de
  contorno quando a aba não está selecionada e cheio quando está, rótulos sempre visíveis.
- Tipografia: os mesmos nomes de estilo viram a escala do M3 (bodyLarge 16/24, titleLarge 22/28...),
  com as fontes da marca. Título da barra no tamanho titleLarge, alinhado à esquerda.
- Formas: cartão 12 dp, quadrados de categoria 16 dp, busca e chips em pílula. Toque mínimo 48 dp.
- Busca: barra de busca do M3 (pílula de 56 dp) em vez do campo da barra do iOS.
- Toque: ripple do Android em tudo que é tocável (`Touchable`).

## Lote 2: catálogo (API)

- `src/api`: cliente da API /v1 (snake_case ↔ camelCase, erros com as mensagens do app SwiftUI).
- `src/state` (zustand): servidor e sessão, catálogo (loja mais próxima, categorias, produtos, lojas perto),
  carrinho por loja (salvo no aparelho) e avisos (snack bar).
- Início igual ao SwiftUI: banner laranja, carrossel de banners, categorias 2x5 + Todas, Para o seu projeto,
  Destaques, Até R$ 20, Lojas perto de você (20 por vez, carregando ao rolar), puxar para atualizar.
- Telas por cima das abas (pilha da raiz): Categorias, Categoria (busca dentro), Produto (quantidade,
  adicionar, aviso de carrinho de outra loja), Loja (capa na cor dela, busca e filtros no servidor).
- Decisão: produto, loja e categoria abrem por cima das abas (sem a barra de abas), em vez de dentro de
  cada aba como no SwiftUI. Fica igual no Android e no iPhone e evita repetir rotas em cada aba.
- Sem catálogo de teste offline: o app usa sempre a API (sem servidor, mostra o erro).

## Lote 3: Busca

- Estilo Spotify como no SwiftUI: buscas populares, Em alta e categorias em cartões coloridos; campo
  focado e vazio mostra sugestões e categorias; digitando, resultados.
- Diferença: a busca usa o servidor (FTS5 com sinônimos do balcão, na loja da Início); sem servidor, cai
  na busca local do catálogo carregado.
- Busca por foto (`/busca-foto`): ML Kit no aparelho (`@react-native-ml-kit/image-labeling` e
  `text-recognition`, grátis e offline), com o mesmo dicionário inglês → português do app SwiftUI.

## Lote 4: carrinho, pedido e endereço

- Carrinho (aba): uma loja por vez, barra de frete grátis, quantidade com lixeira no 1, pedido mínimo,
  "Limpar" com confirmação. "Finalizar pedido" abre `/checkout` em folha.
- Checkout igual ao SwiftUI: cotação do servidor (`POST /v1/orders/quote`) com "Chega até HH:MM",
  veículo e problemas; substituição; pagamento na entrega com troco (máscara de dinheiro); resumo.
  Precisa de conta (lote 5) e de endereço; o endereço sobe para `POST /v1/me/addresses` com lat/lng
  do geocodificador do aparelho (expo-location, grátis).
- Pedidos: lista (em andamento/anteriores), detalhe com linha do tempo, status ao vivo pelo WebSocket
  `/v1/orders/:id/live` (Bearer no cabeçalho; se cair, consulta `GET /v1/orders/:id` a cada 15 s),
  avaliação de 1 toque, "Reportar problema" (`/problema/[id]`) e "Cancelar pedido" enquanto a loja
  não aceitou (a API permite; o SwiftUI ainda não tem). "Peça de novo" na Início.
- Endereço em mapa de tela cheia com pino fixo (`/conta/endereco`): CEP pelo ViaCEP ou "Usar minha
  localização". iPhone: Apple Maps (react-native-maps, sem chave). Android: OpenStreetMap (Leaflet numa
  WebView), porque o Google Maps no Android exige chave com cobrança e o app é 100% gratuito.
- Componentes de formulário em `src/components/Form.tsx` (seções, escolha única com rádio M3 no
  Android, interruptor, campo com máscara, barra fixa embaixo que respeita a barra de abas).

## Lote 5: conta e entrada

- Abertura no primeiro uso (`/abertura`, como o OnboardingView) e depois o endereço no mapa, uma vez só.
- "Continuar com" (`/entrar`): e-mail ou celular → o servidor diz se existe conta com senha
  (`/v1/auth/lookup`) → senha (`/v1/auth/password/login`) ou cadastro (`/cadastro`: código no e-mail
  em 6 caixas com preenchimento automático, nome, outro contato e senha em `/v1/auth/password/set`).
- Diferença do SwiftUI: sem contas guardadas só no aparelho, porque o servidor já tem senha. O teste
  "admin / 123456" entra na conta admin@example.com do servidor (`src/lib/contact.ts`, apagar antes de
  clientes).
- Apple e Google mostram "Em breve": Apple exige conta paga; o Google precisa de clientes OAuth para o
  Android (SHA-1 da chave) e para o bundle com.zereboco.app.rn, e a API aceitar esses ids.
- Conta: foto (galeria/câmera, 512 px JPEG, `PUT /v1/me/avatar`), Seus dados (`PATCH /v1/me` ao sair),
  Endereços, Aparência, Servidor (opções prontas + outro endereço; trocar de servidor sai da conta),
  Sobre, Sair. Abas com contador (carrinho e pedidos em andamento). Início: barra "Entregar em" e o
  catálogo recarrega pelo ponto do endereço escolhido.

## Lote 6: Minha loja (lojista)

- Aparece na Conta quando `GET /v1/me` diz `role` merchant/admin. Lista com a próxima ação de cada
  pedido (atualiza a cada 15 s), detalhe com itens, endereço, pagamento, recusar/cancelar, e abrir ou
  fechar a loja. Conta de teste: lojista@example.com.

## Próximos passos

- Login com Google de verdade no Android e no iPhone RN (precisa de ação no Google Cloud).
- Testar tudo no emulador e no iPhone e ajustar.
