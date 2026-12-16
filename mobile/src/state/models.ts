import type { ApiClient } from '../api/client';
import type { APIProduct, APIStore } from '../api/types';
import { formatDistance } from '../lib/money';

export type Product = {
  id: string;
  name: string;
  detail: string;
  unit: string;
  /** Preço em centavos (igual à API). */
  priceCents: number;
  categoryId: string;
  imageURL?: string;
  storeId: string;
  storeName: string;
};

/** Loja do marketplace, como aparece na lista, na tela da loja e no carrinho. */
export type StoreInfo = {
  id: string;
  name: string;
  district?: string;
  city?: string;
  distanceKm?: number;
  deliversHere: boolean;
  isOpen: boolean;
  etaMinutes: number;
  deliveryFeeCents: number;
  minOrderCents: number;
  freeDeliveryOverCents?: number;
  brandColor?: string;
};

export function storeFromAPI(s: APIStore): StoreInfo {
  return {
    id: s.id,
    name: s.name,
    district: s.district ?? undefined,
    city: s.city ?? undefined,
    distanceKm: s.distanceKm ?? undefined,
    deliversHere: s.deliversHere ?? true,
    isOpen: s.isOpen,
    etaMinutes: s.etaMinutes,
    deliveryFeeCents: s.deliveryFeeCents,
    minOrderCents: s.minOrderCents,
    freeDeliveryOverCents: s.freeDeliveryOverCents ?? undefined,
    brandColor: s.brandColor ?? undefined,
  };
}

export function productFromAPI(p: APIProduct, store: StoreInfo, client: ApiClient): Product {
  return {
    id: p.id,
    name: p.name,
    detail: p.description ?? '',
    unit: p.unit,
    priceCents: p.priceCents,
    categoryId: p.categoryId,
    imageURL: p.imageUrl ?? (p.imageKey ? client.imageURL(p.imageKey) : undefined),
    storeId: store.id,
    storeName: store.name,
  };
}

/** "Pinheiros · 1,2 km" */
export function storePlaceLine(store: StoreInfo): string {
  const parts: string[] = [];
  if (store.district) parts.push(store.district);
  if (store.distanceKm !== undefined) parts.push(formatDistance(store.distanceKm));
  return parts.join(' · ');
}

export function etaText(store: StoreInfo): string {
  return `${store.etaMinutes} min`;
}
