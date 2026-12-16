// Formatos de resposta e de envio da API /v1 (backend/README.md), já em camelCase.

export type APICategory = { id: string; name: string; icon: string };
export type CategoriesResponse = { categories: APICategory[] };

export type APIStore = {
  id: string;
  name: string;
  minOrderCents: number;
  deliveryFeeCents: number;
  etaMinutes: number;
  isOpen: boolean;
  distanceKm?: number | null;
  district?: string | null;
  city?: string | null;
  deliversHere?: boolean | null;
  freeDeliveryOverCents?: number | null;
  brandColor?: string | null;
};
export type StoresResponse = { stores: APIStore[]; nextOffset?: number | null };

export type APIProduct = {
  id: string;
  categoryId: string;
  name: string;
  description?: string | null;
  brand?: string | null;
  unit: string;
  priceCents: number;
  stockQty?: number | null;
  imageKey?: string | null;
  imageUrl?: string | null;
};
export type ProductsResponse = { products: APIProduct[]; nextOffset?: number | null };
