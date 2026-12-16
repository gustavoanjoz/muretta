import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Product, StoreInfo } from './models';
import { appStorage } from './storage';

export const MAX_QUANTITY = 99;

export type CartItem = { product: Product; quantity: number };

type CartState = {
  items: CartItem[];
  /** Loja do carrinho (marketplace: um carrinho é sempre de uma loja só). */
  store: StoreInfo | null;
  add: (product: Product, quantity: number, store: StoreInfo) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};

/** Carrinho, guardado no aparelho para não sumir ao fechar o app. */
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      store: null,
      add: (product, quantity, store) => {
        const { items } = get();
        const existing = items.find((i) => i.product.id === product.id);
        const next = existing
          ? items.map((i) => (i.product.id === product.id ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + quantity) } : i))
          : [...items, { product, quantity: Math.min(MAX_QUANTITY, quantity) }];
        set({ items: next, store: items.length === 0 || !get().store ? store : get().store });
      },
      setQuantity: (productId, quantity) => {
        const q = Math.min(MAX_QUANTITY, quantity);
        const items = q <= 0 ? get().items.filter((i) => i.product.id !== productId) : get().items.map((i) => (i.product.id === productId ? { ...i, quantity: q } : i));
        set({ items, store: items.length === 0 ? null : get().store });
      },
      clear: () => set({ items: [], store: null }),
    }),
    { name: 'cart', storage: appStorage, partialize: (s) => ({ items: s.items, store: s.store }) },
  ),
);

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.product.priceCents * i.quantity, 0);
}

/** Taxa de entrega estimada pelo carrinho (a cotação do servidor manda no checkout). */
export function cartDeliveryFee(items: CartItem[], store: StoreInfo | null): number {
  if (!items.length || !store) return 0;
  const subtotal = cartSubtotal(items);
  if (store.freeDeliveryOverCents !== undefined && subtotal >= store.freeDeliveryOverCents) return 0;
  return store.deliveryFeeCents;
}

/** true quando o carrinho já tem itens de outra loja. */
export function cartConflicts(state: { items: CartItem[]; store: StoreInfo | null }, other: StoreInfo): boolean {
  return state.items.length > 0 && !!state.store && state.store.id !== other.id;
}
