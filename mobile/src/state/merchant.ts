import type { Icon } from '../components/icons';
import { BellRingingIcon, CheckCircleIcon, HouseIcon, InfoIcon, MopedIcon, PackageIcon, XCircleIcon } from '../components/icons';
import { apiClient } from './backend';

/** Rotas do lojista (/v1/merchant). No piloto a própria loja aceita, separa, entrega e avança cada pedido. */

export type MerchantOrder = { id: string; status: string; totalCents: number; paymentMethod: string; createdAt: string };

export type MerchantOrderDetail = {
  id: string;
  status: string;
  deliveryAddress: { label?: string | null; street: string; number: string; complement?: string | null; district: string; city: string; state: string; cep: string; reference?: string | null; recipientName?: string | null; recipientPhone?: string | null };
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  paymentMethod: string;
  changeForCents?: number | null;
  notes?: string | null;
  items: { productId: string; name: string; unit: string; unitPriceCents: number; qty: number }[];
};

export type Stage = 'placed' | 'accepted' | 'preparing' | 'out_for_delivery' | 'delivered' | 'canceled' | 'rejected' | 'unknown';

const STAGES: Record<Stage, { title: string; icon: Icon; tone: 'brand' | 'success' | 'danger' | 'secondary' }> = {
  placed: { title: 'Novo pedido', icon: BellRingingIcon, tone: 'brand' },
  accepted: { title: 'Aceito', icon: CheckCircleIcon, tone: 'brand' },
  preparing: { title: 'Separando', icon: PackageIcon, tone: 'brand' },
  out_for_delivery: { title: 'Saiu para entrega', icon: MopedIcon, tone: 'brand' },
  delivered: { title: 'Entregue', icon: HouseIcon, tone: 'success' },
  canceled: { title: 'Cancelado', icon: XCircleIcon, tone: 'danger' },
  rejected: { title: 'Recusado', icon: XCircleIcon, tone: 'danger' },
  unknown: { title: 'Status desconhecido', icon: InfoIcon, tone: 'secondary' },
};

export function stageOf(status: string): Stage {
  return status in STAGES ? (status as Stage) : 'unknown';
}

export function stageInfo(stage: Stage) {
  return STAGES[stage];
}

export function stageIsOpen(stage: Stage): boolean {
  return stage === 'placed' || stage === 'accepted' || stage === 'preparing' || stage === 'out_for_delivery';
}

/** Próximo passo normal (botão principal). */
export function nextStep(stage: Stage): { stage: Stage; label: string } | null {
  switch (stage) {
    case 'placed':
      return { stage: 'accepted', label: 'Aceitar pedido' };
    case 'accepted':
      return { stage: 'preparing', label: 'Começar a separar' };
    case 'preparing':
      return { stage: 'out_for_delivery', label: 'Saiu para entrega' };
    case 'out_for_delivery':
      return { stage: 'delivered', label: 'Marcar como entregue' };
    default:
      return null;
  }
}

/** Saída para interromper o pedido, quando a API permite. */
export function stopStep(stage: Stage): { stage: Stage; label: string } | null {
  if (stage === 'placed') return { stage: 'rejected', label: 'Recusar pedido' };
  if (stage === 'accepted' || stage === 'preparing') return { stage: 'canceled', label: 'Cancelar pedido' };
  return null;
}

export function shortId(id: string): string {
  return id.slice(-6).toUpperCase();
}

export function paymentFromAPI(value: string): string {
  return { pix_on_delivery: 'Pix', card_on_delivery: 'Cartão na entrega', cash: 'Dinheiro' }[value] ?? value;
}

export async function merchantOrders(): Promise<MerchantOrder[]> {
  return (await apiClient().send<{ orders: MerchantOrder[] }>('GET', 'v1/merchant/orders')).orders;
}

export async function merchantOrderDetail(id: string): Promise<MerchantOrderDetail> {
  return (await apiClient().send<{ order: MerchantOrderDetail }>('GET', `v1/orders/${id}`)).order;
}

export async function setOrderStage(id: string, stage: Stage): Promise<void> {
  await apiClient().send('POST', `v1/merchant/orders/${id}/status`, { body: { status: stage } });
}

export async function setStoreOpen(isOpen: boolean): Promise<void> {
  await apiClient().send('PATCH', 'v1/merchant/store', { body: { isOpen } });
}
