/** Tipos do pedido e da entrega, com os mesmos textos do app SwiftUI (Models/Order.swift e Delivery.swift). */

export type PaymentMethod = 'pix' | 'card' | 'cash';

export const PAYMENT_METHODS: { id: PaymentMethod; title: string; api: string }[] = [
  { id: 'pix', title: 'Pix', api: 'pix_on_delivery' },
  { id: 'card', title: 'Cartão na entrega', api: 'card_on_delivery' },
  { id: 'cash', title: 'Dinheiro', api: 'cash' },
];

export function paymentTitle(method: PaymentMethod): string {
  return PAYMENT_METHODS.find((m) => m.id === method)?.title ?? method;
}

export function paymentAPIValue(method: PaymentMethod): string {
  return PAYMENT_METHODS.find((m) => m.id === method)?.api ?? method;
}

/** Etapas do pedido no app (a API tem mais status; veja `statusFromAPI`). */
export type OrderStatus = 'received' | 'preparing' | 'onTheWay' | 'delivered' | 'canceled';

/** Etapas da linha do tempo (cancelado fica de fora). */
export const ORDER_STEPS: OrderStatus[] = ['received', 'preparing', 'onTheWay', 'delivered'];

const STATUS_ORDER: OrderStatus[] = [...ORDER_STEPS, 'canceled'];

export function statusRank(status: OrderStatus): number {
  return STATUS_ORDER.indexOf(status);
}

export function isFinished(status: OrderStatus): boolean {
  return status === 'delivered' || status === 'canceled';
}

export const STATUS_TITLES: Record<OrderStatus, string> = {
  received: 'Pedido recebido',
  preparing: 'Separando os itens',
  onTheWay: 'Saiu para entrega',
  delivered: 'Entregue',
  canceled: 'Cancelado',
};

export function statusFromAPI(value: string): OrderStatus | null {
  switch (value) {
    case 'placed':
      return 'received';
    case 'accepted':
    case 'preparing':
      return 'preparing';
    case 'out_for_delivery':
      return 'onTheWay';
    case 'delivered':
      return 'delivered';
    case 'canceled':
    case 'rejected':
      return 'canceled';
    default:
      return null;
  }
}

/** O que fazer se faltar um item na loja (`substitution_policy`). */
export type SubstitutionPolicy = 'call' | 'similar' | 'remove';

export const SUBSTITUTIONS: { id: SubstitutionPolicy; title: string; detail: string }[] = [
  { id: 'call', title: 'Me avisar antes', detail: 'A loja liga ou manda mensagem antes de mudar algo.' },
  { id: 'similar', title: 'Trocar por similar', detail: 'Mesma medida e função, outra marca. Diferença de preço ajustada na entrega.' },
  { id: 'remove', title: 'Tirar o item', detail: 'O item sai do pedido e do valor.' },
];

export function substitutionTitle(policy: SubstitutionPolicy): string {
  return SUBSTITUTIONS.find((s) => s.id === policy)?.title ?? policy;
}

/** Tipo de problema reportado (`kind` de POST /v1/orders/:id/issues). */
export type IssueKind = 'missing_item' | 'wrong_item' | 'damaged' | 'late' | 'other';

export const ISSUE_KINDS: { id: IssueKind; title: string }[] = [
  { id: 'missing_item', title: 'Faltou item' },
  { id: 'wrong_item', title: 'Item errado' },
  { id: 'damaged', title: 'Chegou danificado' },
  { id: 'late', title: 'Atrasou' },
  { id: 'other', title: 'Outro problema' },
];

export function issueTitle(kind: IssueKind): string {
  return ISSUE_KINDS.find((k) => k.id === kind)?.title ?? kind;
}

/** Veículo decidido pelo servidor pelo peso e pela maior medida do carrinho. */
export type DeliveryVehicle = 'moto' | 'carro';

export function vehicleTitle(vehicle: DeliveryVehicle): string {
  return vehicle === 'moto' ? 'Vai de moto' : 'Vai de carro';
}

/** "14:40", no relógio de 24 h usado no Brasil. */
export function clock(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Texto dos `problems` da cotação. */
export function problemMessage(code: string): string {
  switch (code) {
    case 'store_closed':
      return 'A loja está fechada agora.';
    case 'too_big_for_delivery':
      return 'Algum item é grande ou pesado demais para a entrega desta loja.';
    case 'out_of_stock':
      return 'Um dos produtos acabou no estoque. Ajuste o carrinho.';
    case 'below_min_order':
      return 'O pedido não atingiu o valor mínimo da loja.';
    default:
      return `A loja não consegue atender este pedido agora (${code}).`;
  }
}
