# Portal da loja da Muretta (web)

Portal onde o estabelecimento recebe pedidos, cuida do catálogo e dos dados da loja. O portal admin entra depois, no mesmo app.

- React 19 + Vite + TypeScript, publicado no Cloudflare Pages (grátis).
- Design system **Lime** (design.how), instalado com `npx shadcn@latest add https://design.how/r/lime/<nome>.json`.
  Componentes em `src/components/lime/`. Exceção da marca: o verde-limão virou o **amarelo #FFD65A** (texto roxo escuro #351657),
  o roxo **#6331B7** fica só na linha de destaque e no foco. O resto é o Lime original (cinzas quentes, botões pretos). Fonte Inter no lugar da Hanken Grotesk (pedido do Gustavo). Só `tokens.css` muda.
- Fontes servidas pelo próprio site: Inter (texto) e Bricolage Grotesque (títulos e logotipo da Muretta).
- Telas em `src/app/pages/`, uma por arquivo, cada uma baixada só quando abre.
- API: `src/lib/api/`. Sem `VITE_API_URL` o portal usa a loja simulada (12 mil produtos, pedido novo a cada 45 a 90 s). O contrato está em `CONTRATO-API.md`.

## Desempenho (PCs fracos)

- Catálogo virtualizado: só as linhas visíveis existem, recicladas ao rolar, com `contain: strict` e `transform`.
- Campos da tabela são `<input>` simples com o estilo do Lime; classes calculadas uma vez.
- Estado de pedidos e relógio fora do React: um pedido novo não redesenha o catálogo.
- Alarme gerado com Web Audio (nenhum arquivo de som). Nada de biblioteca de gráficos, blur ou animação em loop.
- Medido com a CPU 6x mais lenta: rolagem rápida do catálogo sem quadros longos.

## Rodar

```bash
cd web
npm ci
npm run dev      # http://localhost:5173
npm run build    # gera dist/
npx wrangler pages deploy dist --project-name ze-reboco-loja --branch main
```
