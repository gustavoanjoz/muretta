import { create } from 'zustand';

import { ApiError } from '../api/errors';
import type { APIStore, CategoriesResponse, ProductsResponse, StoresResponse } from '../api/types';
import { errorMessage } from '../api/errors';
import { categories as staticCategories } from '../data/categories';
import { apiClient } from './backend';
import { type Product, productFromAPI, type StoreInfo, storeFromAPI } from './models';

export type CatalogCategory = { id: string; name: string };

/** SUPOSIÇÃO (igual ao app SwiftUI): sem endereço, as lojas são buscadas a partir do centro de SP. */
export const DEFAULT_POINT = { lat: -23.5505, lng: -46.6333 };

type CatalogState = {
  point: { lat: number; lng: number };
  /** Loja da Início: a mais próxima que entrega no ponto. */
  store: StoreInfo | null;
  /** Todas as categorias da API. */
  allCategories: CatalogCategory[];
  /** Categorias que a loja da Início tem. */
  categories: CatalogCategory[];
  products: Product[];
  /** Produtos e lojas já vistos em qualquer tela, por id (detalhe do produto, carrinho). */
  knownProducts: Record<string, Product>;
  knownStores: Record<string, StoreInfo>;
  nearby: StoreInfo[];
  nearbyNextOffset: number | null;
  isLoading: boolean;
  isLoadingNearby: boolean;
  error: string | null;
  load: (point?: { lat: number; lng: number }) => Promise<void>;
  loadMoreNearby: () => Promise<void>;
  remember: (data: { products?: Product[]; stores?: StoreInfo[] }) => void;
  /** Busca uma loja que ainda não foi vista (link direto para a tela da loja). */
  fetchStore: (id: string) => Promise<void>;
};

export const useCatalog = create<CatalogState>()((set, get) => ({
  point: DEFAULT_POINT,
  store: null,
  allCategories: [],
  categories: [],
  products: [],
  knownProducts: {},
  knownStores: {},
  nearby: [],
  nearbyNextOffset: 0,
  isLoading: false,
  isLoadingNearby: false,
  error: null,

  remember: ({ products = [], stores = [] }) =>
    set((state) => ({
      knownProducts: { ...state.knownProducts, ...Object.fromEntries(products.map((p) => [p.id, p])) },
      knownStores: { ...state.knownStores, ...Object.fromEntries(stores.map((s) => [s.id, s])) },
    })),

  fetchStore: async (id) => {
    try {
      const { point } = get();
      const data = await apiClient().send<{ store: APIStore }>('GET', `v1/stores/${id}`, { query: { lat: point.lat, lng: point.lng } });
      get().remember({ stores: [storeFromAPI(data.store)] });
    } catch {
      // A tela mostra "Loja não encontrada".
    }
  },

  /** Carrega a loja mais próxima que entrega no ponto, com categorias e produtos, e a 1ª página de lojas. */
  load: async (point = get().point) => {
    set({ isLoading: true, error: null, point });
    const client = apiClient();
    try {
      const [stores, cats] = await Promise.all([
        client.send<StoresResponse>('GET', 'v1/stores', { query: { lat: point.lat, lng: point.lng } }),
        client.send<CategoriesResponse>('GET', 'v1/categories'),
      ]);
      const first = stores.stores[0];
      if (!first) throw new ApiError('no_store');
      const store = storeFromAPI(first);
      const apiProducts: ProductsResponse['products'] = [];
      let offset: number | null | undefined = 0;
      while (offset !== null && offset !== undefined && apiProducts.length < 300) {
        const page: ProductsResponse = await client.send<ProductsResponse>('GET', `v1/stores/${store.id}/products`, { query: { offset } });
        apiProducts.push(...page.products);
        offset = page.nextOffset;
      }
      const products = apiProducts.map((p) => productFromAPI(p, store, client));
      const allCategories = cats.categories.map((c) => ({ id: c.id, name: c.name }));
      set({
        store,
        allCategories,
        categories: allCategories.filter((c) => products.some((p) => p.categoryId === c.id)),
        products,
      });
      get().remember({ products, stores: [store] });
    } catch (error) {
      set({ error: errorMessage(error, 'Não deu para carregar o catálogo.') });
    } finally {
      set({ isLoading: false });
    }
    set({ nearby: [], nearbyNextOffset: 0 });
    await get().loadMoreNearby();
  },

  /** "Lojas perto de você": próxima página de 20 lojas por distância. */
  loadMoreNearby: async () => {
    const { nearbyNextOffset: offset, isLoadingNearby, point } = get();
    if (offset === null || isLoadingNearby) return;
    set({ isLoadingNearby: true });
    try {
      const page = await apiClient().send<StoresResponse>('GET', 'v1/stores', {
        query: { lat: point.lat, lng: point.lng, scope: 'all', offset, limit: 20 },
      });
      const stores = page.stores.map(storeFromAPI);
      get().remember({ stores });
      set((state) => {
        const seen = new Set(state.nearby.map((s) => s.id));
        return { nearby: [...state.nearby, ...stores.filter((s) => !seen.has(s.id))], nearbyNextOffset: page.nextOffset ?? null };
      });
    } catch {
      set({ nearbyNextOffset: null });
    } finally {
      set({ isLoadingNearby: false });
    }
  },
}));

/** Categoria pelo id (nome), mesmo das que a loja da Início não tem. */
export function categoryName(id: string): string {
  return useCatalog.getState().allCategories.find((c) => c.id === id)?.name ?? staticCategories.find((c) => c.id === id)?.name ?? id;
}
