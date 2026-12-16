import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { errorMessage } from '../../../api/errors';
import { AppText } from '../../../components/AppText';
import { EmptyState } from '../../../components/EmptyState';
import { FormRow, FormSection, SummaryRow } from '../../../components/Form';
import {
  ArrowsClockwiseIcon,
  CarIcon,
  ChatCircleDotsIcon,
  ChatTextIcon,
  CheckCircleIcon,
  CircleIcon,
  CreditCardIcon,
  MapPinIcon,
  MinusCircleIcon,
  MoneyIcon,
  PackageIcon,
  PhoneIcon,
  QrCodeIcon,
  ScooterIcon,
  StarIcon,
  StorefrontIcon,
  XCircleIcon,
} from '../../../components/icons';
import { STATUS_ICONS } from '../../../components/OrderStatusBadge';
import { Touchable } from '../../../components/Touchable';
import { formatMoney } from '../../../lib/money';
import { clock, isFinished, issueTitle, ORDER_STEPS, type OrderStatus, paymentTitle, statusRank, STATUS_TITLES, substitutionTitle, vehicleTitle } from '../../../state/delivery';
import { cancelOrder, type Order, orderSubtotal, orderTotal, rateOrder, useOrders } from '../../../state/orders';
import { MinTouch, Spacing, useTheme } from '../../../theme';

const PAYMENT_ICONS = { pix: QrCodeIcon, card: CreditCardIcon, cash: MoneyIcon } as const;
const SUBSTITUTION_ICONS = { call: PhoneIcon, similar: ArrowsClockwiseIcon, remove: MinusCircleIcon } as const;

/** Acompanhamento: prazo, etapas ao vivo, avaliação, problemas, itens e valores. */
export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const order = useOrders((s) => s.orders.find((o) => o.id === id));
  const [canceling, setCanceling] = useState(false);

  // Vibra quando o pedido é entregue com a tela aberta.
  const lastStatus = useRef(order?.status);
  useEffect(() => {
    if (order?.status === 'delivered' && lastStatus.current && lastStatus.current !== 'delivered') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    lastStatus.current = order?.status;
  }, [order?.status]);

  if (!order) return <EmptyState icon={PackageIcon} title="Pedido não encontrado" message="Volte para a lista de pedidos." />;

  const header =
    order.status === 'delivered' ? 'Entregue' : order.status === 'canceled' ? 'Cancelado' : order.promisedAt ? `Chega até ${clock(order.promisedAt)}` : 'Acompanhe a entrega';

  const rate = async (value: number) => {
    Haptics.selectionAsync();
    try {
      await rateOrder(order.id, value);
    } catch (e) {
      Alert.alert('Não deu para enviar', errorMessage(e, 'Tente de novo em instantes.'));
    }
  };

  const confirmCancel = () =>
    Alert.alert('Cancelar o pedido?', 'A loja ainda não aceitou, então dá para cancelar sem custo.', [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Cancelar pedido',
        style: 'destructive',
        onPress: async () => {
          setCanceling(true);
          try {
            await cancelOrder(order.id);
          } catch (e) {
            Alert.alert('Não deu para cancelar', errorMessage(e, 'Tente de novo em instantes.'));
          } finally {
            setCanceling(false);
          }
        },
      },
    ]);

  const PaymentIcon = PAYMENT_ICONS[order.payment];
  const reported = order.reportedIssues ?? [];
  const canReport = statusRank(order.status) >= statusRank('onTheWay') && order.status !== 'canceled';

  return (
    <>
      <Stack.Screen options={{ title: `Pedido #${order.number}`, headerLargeTitle: false }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}>
        <FormSection title={header}>
          {order.status === 'canceled' ? (
            <FormRow icon={XCircleIcon} tone="danger">
              <AppText tone="danger">Pedido cancelado</AppText>
            </FormRow>
          ) : (
            <Timeline status={order.status} />
          )}
        </FormSection>

        {order.status === 'received' ? (
          <Touchable onPress={confirmCancel} disabled={canceling} accessibilityRole="button" style={{ alignSelf: 'center', padding: Spacing.sm, minHeight: MinTouch, justifyContent: 'center' }}>
            <AppText tone="danger" weight="semibold">
              {canceling ? 'Cancelando…' : 'Cancelar pedido'}
            </AppText>
          </Touchable>
        ) : null}

        {order.status === 'delivered' ? (
          <FormSection title="Como foi a entrega?" footer={order.rating ? 'Obrigado! A loja recebe sua nota.' : undefined}>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm }}>
              {[1, 2, 3, 4, 5].map((value) => {
                const filled = value <= (order.rating ?? 0);
                return (
                  <Touchable
                    key={value}
                    borderlessRipple
                    onPress={() => rate(value)}
                    accessibilityRole="button"
                    accessibilityLabel={value === 1 ? '1 estrela' : `${value} estrelas`}
                    accessibilityState={{ selected: value === order.rating }}
                    style={{ width: MinTouch, height: MinTouch, alignItems: 'center', justifyContent: 'center' }}>
                    <StarIcon size={28} weight={filled ? 'fill' : 'regular'} color={filled ? colors.brand : colors.textSecondary} />
                  </Touchable>
                );
              })}
            </View>
          </FormSection>
        ) : null}

        {canReport ? (
          <FormSection footer={reported.length ? `Reportado: ${reported.map(issueTitle).join(', ')}. A loja vai analisar.` : undefined}>
            <Touchable onPress={() => router.push({ pathname: '/problema/[id]', params: { id: order.id } })} accessibilityRole="button">
              <FormRow icon={ChatCircleDotsIcon} tone="brand">
                <AppText tone="brand" weight="semibold">
                  Reportar problema
                </AppText>
              </FormRow>
            </Touchable>
          </FormSection>
        ) : null}

        <FormSection title="Loja">
          <FormRow icon={StorefrontIcon}>
            <AppText>{order.storeName}</AppText>
          </FormRow>
        </FormSection>

        <FormSection title="Entrega">
          <FormRow icon={MapPinIcon} separator>
            <AppText>{order.address}</AppText>
          </FormRow>
          {order.notes ? (
            <FormRow icon={ChatTextIcon} separator>
              <AppText>{order.notes}</AppText>
            </FormRow>
          ) : null}
          <FormRow icon={PaymentIcon} separator={!!order.substitution || !!order.vehicle}>
            <AppText>{paymentText(order)}</AppText>
          </FormRow>
          {order.substitution ? (
            <FormRow icon={SUBSTITUTION_ICONS[order.substitution]} separator={!!order.vehicle}>
              <AppText>Se faltar item: {substitutionTitle(order.substitution).toLowerCase()}</AppText>
            </FormRow>
          ) : null}
          {order.vehicle ? (
            <FormRow icon={order.vehicle === 'carro' ? CarIcon : ScooterIcon}>
              <AppText>{vehicleTitle(order.vehicle)}</AppText>
            </FormRow>
          ) : null}
        </FormSection>

        <FormSection title="Itens">
          {order.items.map((item, i) => (
            <SummaryRow key={item.product.id} label={`${item.quantity}× ${item.product.name}`} value={formatMoney(item.product.priceCents * item.quantity)} separator={i < order.items.length - 1} />
          ))}
        </FormSection>

        <FormSection title="Valores">
          <SummaryRow label="Subtotal" value={formatMoney(orderSubtotal(order))} separator />
          <SummaryRow label="Entrega" value={order.deliveryFeeCents === 0 ? 'Grátis' : formatMoney(order.deliveryFeeCents)} separator />
          <SummaryRow label="Total" value={formatMoney(orderTotal(order))} bold />
        </FormSection>
      </ScrollView>
    </>
  );
}

function paymentText(order: Order): string {
  let text = order.payment === 'card' ? paymentTitle(order.payment) : `${paymentTitle(order.payment)} na entrega`;
  if (order.changeForCents) text += ` · troco para ${formatMoney(order.changeForCents)}`;
  return text;
}

/** Linha do tempo vertical. O estado não depende só da cor: feito tem check, atual tem negrito. */
function Timeline({ status }: { status: OrderStatus }) {
  const { colors } = useTheme();
  const current = statusRank(status);
  return (
    <View style={{ padding: Spacing.md }}>
      {ORDER_STEPS.map((step, index) => {
        const rank = statusRank(step);
        const done = rank < current || status === 'delivered';
        const isCurrent = rank === current && !isFinished(status);
        const StepIcon = done ? CheckCircleIcon : isCurrent ? STATUS_ICONS[step] : CircleIcon;
        const color = done ? colors.successText : isCurrent ? colors.brand : colors.textTertiary;
        return (
          <View
            key={step}
            accessible
            accessibilityLabel={STATUS_TITLES[step]}
            accessibilityValue={{ text: done ? 'Concluído' : isCurrent ? 'Etapa atual' : 'Pendente' }}
            style={{ flexDirection: 'row', gap: Spacing.md }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
                <StepIcon size={24} weight={done || isCurrent ? 'fill' : 'regular'} color={color} />
              </View>
              {index < ORDER_STEPS.length - 1 ? <View style={{ width: 2, height: Spacing.lg, backgroundColor: rank < current ? colors.successText : colors.separator }} /> : null}
            </View>
            <AppText weight={isCurrent || (status === 'delivered' && step === 'delivered') ? 'semibold' : 'regular'} tone={rank <= current ? 'primary' : 'secondary'} style={{ paddingTop: 3 }}>
              {STATUS_TITLES[step]}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}
