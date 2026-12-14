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
- **iPhone**: virá num lote próximo (GitHub Actions no macOS + Sideloadly, como o app SwiftUI).

## Decisões do lote 1

- Expo SDK 58 + expo-router (rotas em `src/app`), TypeScript.
- Abas nativas (`expo-router/unstable-native-tabs`): Liquid Glass no iOS 26, barra Material 3 no Android.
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

## Próximos lotes

1. Catálogo e produto (dados da API `https://ze-reboco-api.ze-reboco-api.workers.dev`)
2. Busca
3. Carrinho (um por loja) e pedido
4. Conta, entrar e endereço
