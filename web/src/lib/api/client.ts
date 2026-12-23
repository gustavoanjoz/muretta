import type { Category, LiveEvent, Me, Metrics, Order, OrderStatus, Product, ProductPage, ProductQuery, Store } from './types';

/** O que o portal precisa da API. As telas só conhecem esta interface. */
export interface Api {
  mode: 'demo' | 'live';
  login(identifier: string, password: string): Promise<{ token: string; expires_at: string }>;
  me(): Promise<Me>;
  store(): Promise<Store>;
  updateStore(patch: Partial<Store>): Promise<Store>;
  categories(): Promise<Category[]>;
  products(q: ProductQuery): Promise<ProductPage>;
  updateProduct(id: string, patch: Partial<Product>): Promise<Product>;
  bulkUpdateProducts(ids: string[], patch: Partial<Pick<Product, 'is_active' | 'stock_qty'>>): Promise<{ updated: number }>;
  orders(filter: 'active' | 'history'): Promise<Order[]>;
  setOrderStatus(id: string, status: OrderStatus): Promise<Order>;
  metrics(days: number): Promise<Metrics>;
  subscribe(fn: (e: LiveEvent) => void): () => void;
  simulateOrder?(): void;
}

let impl: Api | null = null;

/** Carrega a API simulada ou a real. A simulada fica num pedaço separado do código. */
export async function getApi(): Promise<Api> {
  if (impl) return impl;
  const url = import.meta.env.VITE_API_URL as string | undefined;
  impl = url ? (await import('./http')).createHttpApi(url) : (await import('./mock')).mockApi;
  return impl;
}
