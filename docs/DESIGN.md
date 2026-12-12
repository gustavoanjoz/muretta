# Design do Zé Reboco

Referência: skill [ui-ux-pro-max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), adaptada ao iOS.
Onde a skill fala de web (hover, cursor, breakpoints, Google Fonts), valem as diretrizes da Apple.

## Direção visual
- Estilo **minimalista/funcional**: fundo do sistema, muito espaço em branco, hierarquia por tipografia.
- Paleta "cinza industrial + laranja de segurança": tons neutros do sistema e o laranja da marca como destaque.
- Fonte do sistema (SF Pro) com estilos do Dynamic Type (`.body`, `.headline`...). Nada de tamanho fixo em texto.
- Ícones: só SF Symbols, sem emoji. Variante `.fill` para categorias, produtos e abas; contorno para metadados.

## Tema
- Por decisão do Gustavo (12/12/2026), o app fica **sempre claro**: `INFOPLIST_KEY_UIUserInterfaceStyle = Light` nas configurações do target.
- O modo escuro continua pronto (cores do catálogo de assets têm variante escura). Para ativar, basta remover essa linha do `project.pbxproj` (Debug e Release).

## Liquid Glass (iOS 26)
- Compilado com o Xcode 26: barras de navegação, abas, toolbars e sheets já ficam de vidro sozinhos.
- Helpers em `Views/BrandButtonStyle.swift`, com fallback para iOS 18: `brandProminentButton()` (vidro proeminente laranja), `glassCapsule()`, `brandGlassCard()`, `bottomBarBackground()` (sem fundo no iOS 26) e `minimizeTabBarOnScroll()`.
- Aba Busca com `role: .search` (fica separada na barra de vidro).
- Vidro só na camada de navegação e controles; conteúdo (listas, cartões de produto) continua sólido.

## Cores e contraste (WCAG)
| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `Color.brand` | #FF4500 | tint, ícones, botões com texto em negrito | 3,4:1 com branco (só texto grande/negrito) |
| `Color.brandText` | #C73600 / escuro #FF6A33 | texto laranja sobre fundo do sistema | 5,3:1 / 7,4:1 |
| `Color.brandDeep` | #C73600 | faixas com texto branco comum | 5,3:1 |

## Espaçamento
Ritmo de 4/8 pt: `Spacing.xs 4`, `sm 8`, `md 16`, `lg 24`, `xl 32`. Raio de cartão `Radius.card 16`.

## Checklist antes de cada lote
- [ ] Texto comum ≥ 4,5:1 em claro e escuro; ícones com significado ≥ 3:1
- [ ] Alvos de toque ≥ 44×44 pt e feedback ao tocar (estilos nativos de botão)
- [ ] Dynamic Type até os tamanhos de acessibilidade sem quebrar layout
- [ ] Ícones decorativos ocultos do VoiceOver; elementos agrupados com rótulo claro
- [ ] Navegação com `NavigationStack` + `navigationDestination`; listas com `List`
- [ ] Respeitar Reduzir Movimento em animações
- [ ] Conteúdo não fica atrás da tab bar ou de barras fixas
