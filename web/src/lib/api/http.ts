// API real (/v1). Usada quando VITE_API_URL está definido no build.
// As rotas marcadas "proposta" estão em web/CONTRATO-API.md e ainda não existem no backend.
import type { Api } from './client';
import type { LiveEvent, Order, Product, ProductPage, Store } from './types';

export function createHttpApi(base: string): Api {
  let token = localStorage.getItem('zr_token') ?? '';
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(base + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as { error?: string }).error ?? `http_${res.status}`);
    }
    return res.status === 204 ? (undefined as T) : res.json();
  }
  const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

  return {
    mode: 'live',
    async login(identifier, password) {
      const r = await call<{ token: string; expires_at: string }>('/v1/auth/password/login', json('POST', { identifier, password }));
      token = r.token;
      localStorage.setItem('zr_token', token);
      return r;
    },
    me: () => call('/v1/me'),
    store: () => call<Store>('/v1/merchant/store'), // proposta: GET
    updateStore: (patch) => call<Store>('/v1/merchant/store', json('PATCH', patch)),
    categories: async () => (await call<{ categories: { id: string; name: string }[] }>('/v1/categories')).categories,
    products: (q) => {
      const p = new URLSearchParams();
      for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
      return call<ProductPage>(`/v1/merchant/products?${p}`); // proposta: paginado por cursor
    },
    updateProduct: (id, patch) => call<Product>(`/v1/merchant/products/${id}`, json('PATCH', patch)),
    bulkUpdateProducts: (ids, patch) => call('/v1/merchant/products/bulk', json('POST', { ids, patch })), // proposta
    orders: async (filter) => (await call<{ orders: Order[] }>(`/v1/merchant/orders?scope=${filter}`)).orders, // proposta: scope
    setOrderStatus: (id, status) => call<Order>(`/v1/merchant/orders/${id}/status`, json('POST', { status })),
    metrics: (days) => call(`/v1/merchant/metrics?days=${days}`),
    subscribe(fn) {
      // proposta: WebSocket da loja inteira, no mesmo Durable Object do status do pedido.
      const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/v1/merchant/live?token=${encodeURIComponent(token)}`);
      ws.onmessage = (m) => fn(JSON.parse(m.data) as LiveEvent);
      return () => ws.close();
    },
  };
}
