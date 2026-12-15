import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { AppText } from '../../../components/AppText';
import { EmptyState } from '../../../components/EmptyState';
import { FormSection } from '../../../components/Form';
import { CaretRightIcon, PackageIcon } from '../../../components/icons';
import { OrderStatusBadge, useStatusColor } from '../../../components/OrderStatusBadge';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { Touchable } from '../../../components/Touchable';
import { formatMoney } from '../../../lib/money';
import { isFinished, STATUS_TITLES } from '../../../state/delivery';
import { type Order, orderItemCount, orderTotal, resumeOrders, useOrders } from '../../../state/orders';
import { MinTouch, Spacing, useTheme } from '../../../theme';

/** Aba Pedidos: em andamento e anteriores; puxar para baixo atualiza o status no servidor. */
export default function OrdersScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const orders = useOrders((s) => s.orders);
  const [refreshing, setRefreshing] = useState(false);
  const active = orders.filter((o) => !isFinished(o.status));
  const past = orders.filter((o) => isFinished(o.status));

  const refresh = async () => {
    setRefreshing(true);
    await resumeOrders();
    setRefreshing(false);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Pedidos' }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.canvas }}
        contentContainerStyle={orders.length ? { padding: Spacing.md, gap: Spacing.lg } : { flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.textSecondary} colors={[colors.brand]} />}>
        {!orders.length ? (
          <View style={{ flex: 1 }}>
            <EmptyState icon={PackageIcon} title="Nenhum pedido ainda" message="Seus pedidos aparecem aqui para você acompanhar a entrega." />
            <View style={{ flexDirection: 'row', paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl }}>
              <PrimaryButton title="Ver produtos" onPress={() => router.navigate('/')} />
            </View>
          </View>
        ) : null}
        {active.length ? (
          <FormSection title="Em andamento">
            {active.map((o, i) => (
              <OrderRow key={o.id} order={o} separator={i < active.length - 1} />
            ))}
          </FormSection>
        ) : null}
        {past.length ? (
          <FormSection title="Anteriores">
            {past.map((o, i) => (
              <OrderRow key={o.id} order={o} separator={i < past.length - 1} />
            ))}
          </FormSection>
        ) : null}
      </ScrollView>
    </>
  );
}

function OrderRow({ order, separator }: { order: Order; separator: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const statusColor = useStatusColor(order.status);
  const count = orderItemCount(order);
  const summary = `${count} ${count === 1 ? 'item' : 'itens'} · ${formatMoney(orderTotal(order))}`;
  return (
    <Touchable
      onPress={() => router.push({ pathname: '/pedidos/[id]', params: { id: order.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Pedido ${order.number}, ${STATUS_TITLES[order.status]}, ${order.storeName}, ${summary}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingLeft: Spacing.md, minHeight: MinTouch + 16 }}>
      <OrderStatusBadge status={order.status} />
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'stretch',
          paddingVertical: Spacing.sm + 2,
          paddingRight: Spacing.md,
          borderBottomWidth: separator ? 0.5 : 0,
          borderBottomColor: colors.separator,
        }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText size="headline">Pedido #{order.number}</AppText>
          <AppText size="subheadline" style={{ color: statusColor }}>
            {STATUS_TITLES[order.status]}
          </AppText>
          <AppText size="footnote" tone="secondary" numberOfLines={1}>
            {order.storeName} · {summary}
          </AppText>
        </View>
        <CaretRightIcon size={16} weight="bold" color={colors.textTertiary} />
      </View>
    </Touchable>
  );
}
