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
- `sort`: `name` (padrão), `category`, `price`, `stock`, `active`, `updated`; `dir`: `asc` ou `desc`.
- Filtros da tela: `categories` (ids separados por vírgula), `price_min` e `price_max` (centavos), `stock_min` e `stock_max`, `has_image` (`true` ou `false`), `updated_days` (alterados nos últimos N dias).
- Foto do produto: `PUT` e `DELETE /v1/merchant/products/:id/image`, como a foto da loja.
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

### 8. Cadastro de loja nova (autocadastro)
A loja se cadastra sozinha em `/cadastro`, a equipe confere e aprova. Tipos em `src/lib/api/applications.ts`. **Decidido pelo Gustavo em 23/12/2026:** a loja se cadastra e a equipe aprova.

| Rota | Quem chama | O que faz |
| --- | --- | --- |
| `POST /v1/merchant/applications` | qualquer pessoa, sem login | Cria o usuário e o pedido de cadastro. Devolve `{ token, application }` |
| `GET /v1/merchant/application` | dono do cadastro | `{ application }` ou `{ application: null }`. A tela de análise lê daqui |
| `PATCH /v1/merchant/applications/:id` | dono do cadastro | Reenvia depois de um pedido de ajuste, com o corpo completo e sem `owner.password`. Só vale em `changes_requested`; volta para `in_review` |
| `GET /v1/admin/applications` | admin | `{ applications: ApplicationRow[] }`: os `Application` mais `city`, `state` e `logo` (miniatura por URL) |
| `GET /v1/admin/applications/:id` | admin | `{ application: ApplicationDetail }`: a linha mais `input` (o corpo enviado, sem senha) e `registry` |
| `POST /v1/admin/applications/:id/decision` | admin | `{ status: "approved" }`, `{ status: "changes_requested", requests: [{ section, message }] }` ou `{ status: "rejected", reject_reason }`. Devolve o `ApplicationDetail` atualizado |

Corpo do envio:

```json
{
  "company": { "cnpj": "12ABC34501DE35", "legal_name": "Center Okinalar Ltda", "phone": "1140028922" },
  "address": { "cep": "01001000", "street": "Praça da Sé", "number": "70", "complement": null, "district": "Sé", "city": "São Paulo", "state": "SP" },
  "store": { "name": "Okinalar", "category_ids": ["ferramentas", "tintas"], "logo": "data:image/jpeg;base64,..." },
  "delivery": {
    "delivery_radius_km": 8, "prep_minutes": 25, "min_order_cents": 0, "delivery_fee_cents": 990,
    "car_delivery_fee_cents": null, "free_delivery_over_cents": null,
    "hours": [{ "weekday": 1, "opens_at": "08:00", "closes_at": "18:00" }]
  },
  "owner": { "name": "Maria da Silva", "email": "maria@loja.com.br", "phone": "11987654321", "password": "..." }
}
```

`Application` devolvido: `id`, `code` (protocolo curto), `status` (`in_review`, `changes_requested`, `approved`, `rejected`), `submitted_at`, `store_name`, `owner_email`, `requests: [{ section, message }]`, `reject_reason`. `section` é `empresa`, `endereco`, `loja`, `entrega` ou `acesso`, e abre a etapa certa no portal.

Erros que a tela já trata: `409 cnpj_in_use`, `409 email_in_use` e, na decisão, `409 already_decided` (outra pessoa da equipe decidiu antes).

A tela da equipe fica em `/admin` (tipos em `src/lib/api/admin.ts`). `last_requests` traz o que foi pedido antes do reenvio. `registry` é o que a Receita diz do CNPJ, consultado pelo servidor: `{ situation, legal_name, cep, number, address }`, ou `null` se não respondeu ou não achou. Todas as rotas `/v1/admin/*` precisam conferir o papel `admin` no servidor: a página é pública e só esconde dados porque a API recusa.

O que muda no backend:

- **Tabela nova `store_applications`**, em vez de criar a linha em `stores` no envio. `stores` não tem situação e exige `lat`/`lng`; assim nenhuma loja em análise aparece no app. A loja nasce na aprovação, com `is_open = 0`, e o usuário vira `merchant`.
- **Campos novos em `stores`:** `legal_name` e `complement`. Categorias vendidas: tabela de ligação ou coluna JSON.
- **CNPJ é texto, não número.** Os novos podem ter letras nas 12 primeiras posições (os 2 dígitos finais seguem numéricos). Guardar sem máscara, em maiúsculas, com índice único entre lojas e cadastros não recusados. O servidor precisa repetir a validação dos dígitos: módulo 11, cada caractere valendo o código ASCII menos 48 (`isCnpj` em `src/app/lib/validate.ts`). Vale conferir com o código oficial do Serpro.
- **`lat`/`lng`:** achar pelo endereço na aprovação. O admin confere o ponto no mapa.
- **Foto:** chega reduzida pelo navegador (até 1000 px, JPEG, estimativa: 100 a 300 KB). O servidor deve limitar o corpo a 1 MB e conferir se é imagem.
- **E-mail:** o aviso da decisão e a confirmação do endereço dependem do envio de e-mail, que ainda não está ligado. Com ele, a etapa Acesso ganha o código de 6 dígitos (`/v1/auth/email/start` e `/verify`). Sem confirmação, alguém pode cadastrar o e-mail de outra pessoa.
- **Proteção:** a rota de envio é pública. Limite por IP (por exemplo, 5 por hora) e Turnstile, que tem plano grátis.
- **Consulta de CNPJ e CEP:** hoje o navegador chama a BrasilAPI direto, só para preencher campos. É serviço público, sem garantia; se falhar, a pessoa digita. O servidor não deve confiar nesses dados: ele faz a própria consulta e devolve em `registry`.
- **Falta texto jurídico:** termos de uso e política de privacidade para lojas. A tela hoje só pede a declaração de que a pessoa representa a empresa.
