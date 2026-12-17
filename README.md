# Fotos de teste das lojas

Branch só de imagens (sem código). Uma foto quadrada por loja de teste do seed `backend/seeds/0004_lojas_teste.sql` mais a `s_exemplo`.
Geradas no Figma (arquivo Zé Reboco, página de artes) com Nano Banana 2: fundo na `brand_color` da loja, emblema claro, sem texto.

- Arquivos: `lojas/<id da loja>.jpg`, 256×256 (o avatar maior do app tem 88 pt, cabe em @3x até ~85 pt).
- Para a API: `lojas.sql` grava a URL raw de cada uma em `stores.logo_key`. O app usa a URL como está quando começa com `http`; se preferir subir no R2, use a chave (ex.: `lojas/s_pinheiros.jpg`) e sirva em `/img/<chave>`.
- Versão em alta (1024 px) fica no Figma, nos nós abaixo, se precisar.

| Loja | Arquivo | Nó no Figma |
|---|---|---|
| `s_pinheiros` | [s_pinheiros.jpg](lojas/s_pinheiros.jpg) | 8:2 |
| `s_vilamariana` | [s_vilamariana.jpg](lojas/s_vilamariana.jpg) | 8:3 |
| `s_mooca` | [s_mooca.jpg](lojas/s_mooca.jpg) | 8:4 |
| `s_santana` | [s_santana.jpg](lojas/s_santana.jpg) | 8:5 |
| `s_lapa` | [s_lapa.jpg](lojas/s_lapa.jpg) | 8:6 |
| `s_tatuape` | [s_tatuape.jpg](lojas/s_tatuape.jpg) | 8:7 |
| `s_ipiranga` | [s_ipiranga.jpg](lojas/s_ipiranga.jpg) | 8:8 |
| `s_butanta` | [s_butanta.jpg](lojas/s_butanta.jpg) | 8:9 |
| `s_belavista` | [s_belavista.jpg](lojas/s_belavista.jpg) | 8:10 |
| `s_perdizes` | [s_perdizes.jpg](lojas/s_perdizes.jpg) | 8:11 |
| `s_moema` | [s_moema.jpg](lojas/s_moema.jpg) | 8:12 |
| `s_saude` | [s_saude.jpg](lojas/s_saude.jpg) | 8:13 |
| `s_penha` | [s_penha.jpg](lojas/s_penha.jpg) | 8:14 |
| `s_campobelo` | [s_campobelo.jpg](lojas/s_campobelo.jpg) | 8:15 |
| `s_freguesia` | [s_freguesia.jpg](lojas/s_freguesia.jpg) | 8:16 |
| `s_exemplo` | [s_exemplo.jpg](lojas/s_exemplo.jpg) | 8:17 |

São imagens de teste: trocar pelas fotos reais de cada lojista antes de abrir para clientes.
