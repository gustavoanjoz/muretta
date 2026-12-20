# Contrato da API para o portal da loja

Proposta para o Andrey conferir. O portal já usa estes formatos com dados simulados (`src/lib/api/mock.ts`); quando a rota existir no backend, basta ligar `VITE_API_URL` no build. Tipos completos em `src/lib/api/types.ts`.

Regras de sempre: JSON, preços em centavos, datas ISO 8601 UTC, `Authorization: Bearer <token>`, erros `{ "error": "<codigo>" }`. Todas as rotas abaixo exigem papel `merchant` (ou `admin`) e agem só sobre a loja do usuário.

## O que já existe e o portal usa como está

| Rota | Uso no portal |
| --- | --- |
| `POST /v1/auth/password/login` | Entrar |
| `GET /v1/me` | Nome e foto de quem está logado |
| `PATCH /v1/merchant/store` | Abrir e fechar a loja, taxas, preparo |
| `POST /v1/merchant/orders/:id/status` | Aceitar, recusar e avançar pedido |
| `PATCH /v1/merchant/products/:id` | Editar preço, estoque, ativo |
| `GET /v1/merchant/metrics?days=` | Resumo |

## Mudanças pedidas

### 1. `GET /v1/merchant/store` (nova)
Devolve a loja inteira, no formato `Store`: endereço, `logo_url`, `cover_url`, `hours` (lista de `{weekday, opens_at, closes_at}`), `rating`, `reviews` e todos os campos de entrega. Hoje só existe o `PATCH`.

`PATCH /v1/merchant/store` passa a aceitar também `name`, `phone`, `delivery_radius_km` e `hours` (substitui a lista inteira).

### 2. Fotos da loja (novas)
`PUT /v1/merchant/store/logo` e `PUT /v1/merchant/store/cover` com a imagem no corpo (JPEG, PNG ou WebP, logo até 200 KB, capa até 500 KB). Se o R2 continuar desligado, dá para guardar no D1 como já é feito com o avatar.

### 3. `GET /v1/merchant/products` paginado e com filtros
Uma loja de material de construção pode ter 10 a 50 mil itens; hoje a rota devolve tudo de uma vez.

`GET /v1/merchant/products?q=&category=&status=&sort=&cursor=&limit=`

- `q`: mesma busca FTS5 do app, também por `sku` e `ean` exatos.
- `status`: `all` (padrão), `active`, `inactive`, `no_stock` (estoque 0), `low_stock` (1 a 5).
- `sort`: `name` (padrão), `price`, `stock`, `updated`.
- `limit`: padrão 200, máximo 500. `cursor`: opaco, vem em `next_cursor`.
- Resposta: `{ products: Product[], total: number, next_cursor: string | null }`. O `total` alimenta o contador "12.000 produtos" e a barra de rolagem.

Índices sugeridos: `products(store_id, name)`, `products(store_id, stock_qty)`, `products(store_id, updated_at)`.

### 4. `POST /v1/merchant/products/bulk` (nova)
`{ ids: string[], patch: { is_active?: boolean, stock_qty?: number } }` → `{ updated: number }`. Até 500 ids por chamada. Serve para pausar ou zerar estoque de vários itens de uma vez.

### 5. `GET /v1/merchant/orders?scope=active|history`
- `active`: `placed`, `accepted`, `preparing`, `out_for_delivery`, sem limite.
- `history`: os demais, os 100 mais recentes (depois paginar por cursor).
- Cada pedido vem completo no formato `Order`: `code` curto para o balcão (4 dígitos), `customer_name`, `customer_phone`, `address`, `items` (com `image_url`), `events`, `open_issues`. Assim a tela não faz uma chamada por pedido.

### 6. `GET /v1/merchant/live` (WebSocket, nova)
Um socket por loja, no mesmo esquema do Durable Object de `/v1/orders/:id/live`. Mensagens:

```json
{ "type": "order_created", "order": { "...": "Order completo" } }
{ "type": "order_updated", "order": { "...": "Order completo" } }
```

O token vai na query (`?token=`), porque o navegador não manda cabeçalho no WebSocket. O portal reconecta sozinho e, ao reconectar, chama `GET /v1/merchant/orders?scope=active` para não perder nada.

### 7. Notificação de pedido novo (depois)
`POST /v1/merchant/push` `{ endpoint, keys: { p256dh, auth } }` para guardar a inscrição de Web Push do navegador, e o envio quando `order_created`. Precisa de um par de chaves VAPID nos segredos do Worker.
