// Tipos do contrato da API usada pelo portal. Espelham backend/README.md (rotas /v1/merchant/*)
// e as rotas novas propostas em web/CONTRATO-API.md. Preços sempre em centavos.

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'canceled'
  | 'rejected';

export type PaymentMethod = 'pix_on_delivery' | 'cash' | 'card_on_delivery';
export type SubstitutionPolicy = 'similar' | 'call' | 'remove';
export type Unit = 'un' | 'kg' | 'm' | 'm2' | 'l' | 'saco' | 'cx' | 'pct';

export interface Me {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'merchant' | 'courier' | 'admin';
  has_avatar: boolean;
  avatar_url?: string | null;
}

export interface StoreHours {
  weekday: number; // 0 = domingo
  opens_at: string; // HH:MM
  closes_at: string;
}

export interface Store {
  id: string;
  name: string;
  cnpj: string | null;
  phone: string | null;
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
  cep: string;
  logo_url: string | null;
  cover_url: string | null;
  brand_color: string | null;
  is_open: boolean;
  delivery_radius_km: number;
  min_order_cents: number;
  delivery_fee_cents: number;
  free_delivery_over_cents: number | null;
  car_delivery_fee_cents: number | null;
  prep_minutes: number;
  hours: StoreHours[];
  rating: number | null;
  reviews: number;
}

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  brand: string | null;
  unit: Unit;
  price_cents: number;
  stock_qty: number;
  is_active: boolean;
  sku: string | null;
  ean: string | null;
  image_url: string | null;
  updated_at: string;
}

export interface ProductPage {
  products: Product[];
  total: number;
  next_cursor: string | null;
}

export interface ProductQuery {
  q?: string;
  category?: string;
  /** Várias categorias (vai como lista separada por vírgula). */
  categories?: string[];
  status?: 'all' | 'active' | 'inactive' | 'no_stock' | 'low_stock';
  sort?: 'name' | 'category' | 'price' | 'stock' | 'active' | 'updated';
  dir?: 'asc' | 'desc';
  price_min?: number; // centavos
  price_max?: number;
  stock_min?: number;
  stock_max?: number;
  has_image?: boolean;
  /** Alterados nos últimos N dias. */
  updated_days?: number;
  cursor?: string | null;
  limit?: number;
}

export interface OrderItem {
  product_id: string;
  name: string;
  unit: Unit;
  unit_price_cents: number;
  qty: number;
  image_url: string | null;
}

export interface OrderAddress {
  street: string;
  number: string;
  complement?: string | null;
  district: string;
  city: string;
  reference?: string | null;
  recipient_name?: string | null;
  place_type: 'casa' | 'obra' | 'loja' | 'outro';
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
}

export interface Order {
  id: string;
  code: string; // código curto para o balcão, ex.: 4821
  status: OrderStatus;
  customer_name: string;
  customer_phone: string;
  created_at: string;
  promised_at: string;
  delivered_at: string | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  payment_method: PaymentMethod;
  change_for_cents: number | null;
  substitution_policy: SubstitutionPolicy;
  vehicle: 'moto' | 'carro';
  notes: string | null;
  address: OrderAddress;
  items: OrderItem[];
  events: OrderEvent[];
  open_issues: number;
}

export interface Metrics {
  days: number;
  orders: number;
  revenue_cents: number;
  avg_ticket_cents: number;
  on_time_pct: number | null;
  avg_rating: number | null;
  reviews: number;
  issue_pct: number | null;
  repurchase_30d_pct: number | null;
  by_day: { day: string; orders: number; revenue_cents: number }[];
  top_products: { product_id: string; name: string; qty: number; image_url: string | null }[];
}

export type LiveEvent =
  | { type: 'order_created'; order: Order }
  | { type: 'order_updated'; order: Order };
