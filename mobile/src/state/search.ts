import type { ProductsResponse } from '../api/types';
import { fold } from '../lib/money';
import { apiClient } from './backend';
import { useCatalog } from './catalog';
import { type Product, productFromAPI } from './models';

/** Busca no catálogo já carregado, sem diferenciar maiúsculas nem acentos (nome, descrição e categoria). */
export function searchLocal(query: string): Product[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const { products, allCategories } = useCatalog.getState();
  return products.filter((p) => {
    const category = allCategories.find((c) => c.id === p.categoryId)?.name ?? '';
    const haystack = fold(`${p.name} ${p.detail} ${category}`);
    return terms.every((t) => haystack.includes(t));
  });
}

/**
 * Busca no servidor, na loja da Início: o backend usa FTS5 sem acento, por prefixo e com sinônimos
 * do balcão (teflon = veda, cabo = fio...). Sem servidor, cai na busca local.
 */
export async function searchProducts(query: string, signal?: AbortSignal): Promise<Product[]> {
  const q = query.trim();
  if (!q) return [];
  const { store, remember } = useCatalog.getState();
  if (!store) return searchLocal(q);
  try {
    const client = apiClient();
    const page = await client.send<ProductsResponse>('GET', `v1/stores/${store.id}/products`, { query: { q }, signal });
    const products = page.products.map((p) => productFromAPI(p, store, client));
    remember({ products });
    return products;
  } catch {
    return searchLocal(q);
  }
}

/** Buscas populares (pílulas da Busca). */
export const popularSearches = ['lâmpada', 'tanque', 'veda rosca', 'pulverizador', 'puxador', 'fita de led'];
