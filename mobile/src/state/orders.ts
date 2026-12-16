import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { ApiError } from '../api/errors';
import type { Address } from './account';
import { addressFormatted } from './account';
import { apiClient, useBackend } from './backend';
import type { CartItem } from './cart';
import {
  type DeliveryVehicle,
  isFinished,
  type IssueKind,
  type OrderStatus,
  type PaymentMethod,
  paymentAPIValue,
  statusFromAPI,
  type SubstitutionPolicy,
} from './delivery';
import { appStorage } from './storage';

export type Order = {
  /** Id local (o do servidor fica em remoteId). */
  id: string;
  number: number;
  createdAt: string;
  items: CartItem[];
  address: string;
  notes: string;
  payment: PaymentMethod;
  changeForCents?: number;
  deliveryFeeCents: number;
  status: OrderStatus;
  remoteId: string;
  storeId: string;
  storeName: string;
  /** "Chega até": prazo prometido pelo servidor (ISO 8601). */
  promisedAt?: string;
  substitution?: SubstitutionPolicy;
  vehicle?: DeliveryVehicle;
  /** Nota de 1 a 5 depois da entrega. */
  rating?: number;
  reportedIssues?: IssueKind[];
};

export function orderSubtotal(order: Order): number {
  return order.items.reduce((sum, i) => sum + i.product.priceCents * i.quantity, 0);
}

export function orderTotal(order: Order): number {
  return orderSubtotal(order) + order.deliveryFeeCents;
}

export function orderItemCount(order: Order): number {
  return order.items.reduce((sum, i) => sum + i.quantity, 0);
}

/** Cotação do checkout (POST /v1/orders/quote). */
export type Quote = {
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  vehicle?: DeliveryVehicle | null;
  etaMinutes?: number | null;
  promisedAt?: string | null;
  missingForFreeDeliveryCents?: number | null;
  problems: string[];
};

type OrderCreated = {
  id: string;
  status: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  promisedAt?: string | null;
  vehicle?: DeliveryVehicle | null;
};

export type PlaceInput = {
  items: CartItem[];
  address: Address;
  notes: string;
  payment: PaymentMethod;
  changeForCents?: number;
  substitution: SubstitutionPolicy;
  storeId: string;
  storeName: string;
};

type OrdersState = {
  orders: Order[];
  nextNumber: number;
  place: (input: PlaceInput) => Promise<Order>;
  setStatus: (id: string, status: OrderStatus) => void;
  patch: (id: string, changes: Partial<Order>) => void;
};

/** Pedidos feitos no app, guardados no aparelho; o status vem do servidor (GET e WebSocket). */
export const useOrders = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: [],
      nextNumber: 1001,
      place: async (input) => {
        if (!input.address.remoteId) throw new ApiError('not_logged_in');
        const created = await apiClient().send<OrderCreated>('POST', 'v1/orders', {
          body: {
            storeId: input.storeId,
            addressId: input.address.remoteId,
            paymentMethod: paymentAPIValue(input.payment),
            items: input.items.map((i) => ({ productId: i.product.id, qty: i.quantity })),
            changeForCents: input.changeForCents,
            notes: input.notes || undefined,
            substitutionPolicy: input.substitution,
          },
        });
        const order: Order = {
          id: `o_${Date.now().toString(36)}`,
          number: get().nextNumber,
          createdAt: new Date().toISOString(),
          items: input.items,
          address: addressFormatted(input.address),
          notes: input.notes,
          payment: input.payment,
          changeForCents: input.changeForCents,
          deliveryFeeCents: created.deliveryFeeCents,
          status: statusFromAPI(created.status) ?? 'received',
          remoteId: created.id,
          storeId: input.storeId,
          storeName: input.storeName,
          promisedAt: created.promisedAt ?? undefined,
          substitution: input.substitution,
          vehicle: created.vehicle ?? undefined,
        };
        set({ orders: [order, ...get().orders], nextNumber: get().nextNumber + 1 });
        connectLive(order);
        return order;
      },
      setStatus: (id, status) => get().patch(id, { status }),
      patch: (id, changes) => set({ orders: get().orders.map((o) => (o.id === id ? { ...o, ...changes } : o)) }),
    }),
    { name: 'orders', storage: appStorage, partialize: (s) => ({ orders: s.orders, nextNumber: s.nextNumber }) },
  ),
);

export function findOrder(id: string): Order | undefined {
  return useOrders.getState().orders.find((o) => o.id === id);
}

export async function quoteOrder(items: CartItem[], addressRemoteId: string, storeId: string, signal?: AbortSignal): Promise<Quote> {
  const response = await apiClient().send<{ quote: Quote }>('POST', 'v1/orders/quote', {
    body: { storeId, addressId: addressRemoteId, items: items.map((i) => ({ productId: i.product.id, qty: i.quantity })) },
    signal,
  });
  return response.quote;
}

// MARK: Acompanhamento ao vivo

const sockets = new Map<string, WebSocket>();
const retries = new Map<string, ReturnType<typeof setTimeout>>();

async function refreshStatus(order: Order): Promise<void> {
  const response = await apiClient().send<{ order: { id: string; status: string } }>('GET', `v1/orders/${order.remoteId}`);
  const status = statusFromAPI(response.order.status);
  if (status) useOrders.getState().setStatus(order.id, status);
}

/** WebSocket /v1/orders/:id/live: recebe {order_id, status, at} a cada mudança. Se cair, tenta de novo em 15 s. */
function connectLive(order: Order): void {
  const { token } = useBackend.getState();
  if (!token || sockets.has(order.id) || isFinished(order.status)) return;
  const url = apiClient().webSocketURL(`v1/orders/${order.remoteId}/live`);
  let socket: WebSocket;
  try {
    // O React Native aceita cabeçalhos no WebSocket (3º argumento); a API exige o Bearer.
    socket = new (WebSocket as unknown as new (url: string, protocols: null, options: { headers: Record<string, string> }) => WebSocket)(url, null, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    scheduleRetry(order.id);
    return;
  }
  sockets.set(order.id, socket);
  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(String(event.data)) as { status?: string };
      const status = data.status ? statusFromAPI(data.status) : null;
      if (status) useOrders.getState().setStatus(order.id, status);
      if (status && isFinished(status)) socket.close();
    } catch {
      // Mensagem que não é JSON: ignora.
    }
  };
  socket.onclose = () => {
    sockets.delete(order.id);
    scheduleRetry(order.id);
  };
  socket.onerror = () => socket.close();
}

function scheduleRetry(id: string): void {
  if (retries.has(id)) return;
  retries.set(
    id,
    setTimeout(async () => {
      retries.delete(id);
      const current = findOrder(id);
      if (!current || isFinished(current.status) || !useBackend.getState().token) return;
      await refreshStatus(current).catch(() => undefined);
      const updated = findOrder(id);
      if (updated) connectLive(updated);
    }, 15000),
  );
}

/** Ao abrir o app ou puxar a lista: atualiza o status dos pedidos em andamento e reconecta. */
export async function resumeOrders(): Promise<void> {
  if (!useBackend.getState().token) return;
  const active = useOrders.getState().orders.filter((o) => !isFinished(o.status));
  await Promise.all(
    active.map(async (order) => {
      await refreshStatus(order).catch(() => undefined);
      const updated = findOrder(order.id);
      if (updated) connectLive(updated);
    }),
  );
}

/** Fecha as conexões ao vivo (ao sair da conta). */
export function disconnectAll(): void {
  for (const socket of sockets.values()) {
    socket.onclose = null;
    socket.close();
  }
  sockets.clear();
  for (const timer of retries.values()) clearTimeout(timer);
  retries.clear();
}

// MARK: Prazo e confiança

/** Avaliação de 1 toque, depois da entrega. */
export async function rateOrder(id: string, rating: number): Promise<void> {
  const order = findOrder(id);
  if (!order) return;
  await apiClient().send('POST', `v1/orders/${order.remoteId}/review`, { body: { rating } });
  useOrders.getState().patch(id, { rating });
}

/** "Reportar problema". A foto fica para quando o R2 estiver ligado no servidor. */
export async function reportIssue(id: string, kind: IssueKind, productId: string | undefined, description: string): Promise<void> {
  const order = findOrder(id);
  if (!order) return;
  await apiClient().send('POST', `v1/orders/${order.remoteId}/issues`, {
    body: { kind, productId, description: description || undefined },
  });
  useOrders.getState().patch(id, { reportedIssues: [...(order.reportedIssues ?? []), kind] });
}

/** Cliente cancela enquanto a loja ainda não aceitou. */
export async function cancelOrder(id: string): Promise<void> {
  const order = findOrder(id);
  if (!order) return;
  await apiClient().send('POST', `v1/orders/${order.remoteId}/cancel`);
  useOrders.getState().setStatus(id, 'canceled');
}
