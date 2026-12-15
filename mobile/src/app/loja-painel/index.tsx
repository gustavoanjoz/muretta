import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';

import { errorMessage } from '../../api/errors';
import { AppText } from '../../components/AppText';
import { FormRow, FormSection } from '../../components/Form';
import { CaretRightIcon, StorefrontIcon, WarningIcon } from '../../components/icons';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StageBadge, useStageColor } from '../../components/StageBadge';
import { Touchable } from '../../components/Touchable';
import { clock } from '../../state/delivery';
import { type MerchantOrder, merchantOrders, nextStep, paymentFromAPI, setOrderStage, setStoreOpen, shortId, stageInfo, stageIsOpen, stageOf } from '../../state/merchant';
import { formatMoney } from '../../lib/money';
import { MinTouch, Spacing, useTheme } from '../../theme';

/** "Minha loja": pedidos da loja do lojista com a próxima ação de cada um. Atualiza a cada 15 s. */
export default function MerchantOrdersScreen() {
  const { colors } = useTheme();
  const [orders, setOrders] = useState<MerchantOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [storeMessage, setStoreMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setOrders(await merchantOrders());
      setError(null);
    } catch (e) {
      setError(errorMessage(e, 'Não deu para carregar os pedidos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => void load(), 15000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const advance = async (order: MerchantOrder) => {
    const next = nextStep(stageOf(order.status));
    if (!next) return;
    setBusyId(order.id);
    try {
      await setOrderStage(order.id, next.stage);
    } catch (e) {
      setError(errorMessage(e, 'Não deu para mudar o status.'));
    }
    await load();
    setBusyId(null);
  };

  const setStore = async (open: boolean) => {
    try {
      await setStoreOpen(open);
      setStoreMessage(open ? 'Loja aberta.' : 'Loja fechada.');
    } catch (e) {
      setStoreMessage(errorMessage(e, 'Não deu para mudar a loja.'));
    }
  };

  const open = orders.filter((o) => stageIsOpen(stageOf(o.status)));
  const finished = orders.filter((o) => !stageIsOpen(stageOf(o.status)));

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
          tintColor={colors.textSecondary}
          colors={[colors.brand]}
        />
      }>
      {error ? (
        <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' }}>
          <WarningIcon size={18} color={colors.textSecondary} />
          <AppText size="subheadline" tone="secondary" style={{ flex: 1 }}>
            {error}
          </AppText>
        </View>
      ) : null}
      {loading && !orders.length ? <ActivityIndicator color={colors.textSecondary} /> : null}

      <FormSection title="Em andamento">
        {!open.length && !loading ? (
          <FormRow>
            <AppText tone="secondary">Nenhum pedido em andamento.</AppText>
          </FormRow>
        ) : null}
        {open.map((o, i) => (
          <OrderRow key={o.id} order={o} busy={busyId === o.id} onAdvance={() => advance(o)} separator={i < open.length - 1} />
        ))}
      </FormSection>

      {finished.length ? (
        <FormSection title="Finalizados">
          {finished.map((o, i) => (
            <OrderRow key={o.id} order={o} busy={false} separator={i < finished.length - 1} />
          ))}
        </FormSection>
      ) : null}

      <FormSection title="Loja" footer={storeMessage ?? 'Com a loja fechada, os clientes não conseguem fazer pedidos.'}>
        <Touchable onPress={() => setStore(true)} accessibilityRole="button" style={{ borderBottomWidth: 0.5, borderBottomColor: colors.separator }}>
          <FormRow icon={StorefrontIcon}>
            <AppText tone="brand" weight="semibold">
              Abrir a loja
            </AppText>
          </FormRow>
        </Touchable>
        <Touchable onPress={() => setStore(false)} accessibilityRole="button">
          <FormRow icon={StorefrontIcon} tone="danger">
            <AppText tone="danger" weight="semibold">
              Fechar a loja
            </AppText>
          </FormRow>
        </Touchable>
      </FormSection>
    </ScrollView>
  );
}

function OrderRow({ order, busy, onAdvance, separator }: { order: MerchantOrder; busy: boolean; onAdvance?: () => void; separator: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const stage = stageOf(order.status);
  const color = useStageColor(stage);
  const next = onAdvance ? nextStep(stage) : null;
  const subtitle = [formatMoney(order.totalCents), paymentFromAPI(order.paymentMethod), order.createdAt ? clock(order.createdAt) : ''].filter(Boolean).join(' · ');
  return (
    <View style={{ padding: Spacing.md, gap: Spacing.sm, borderBottomWidth: separator ? 0.5 : 0, borderBottomColor: colors.separator }}>
      <Touchable
        onPress={() => router.push({ pathname: '/loja-painel/[id]', params: { id: order.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Pedido ${shortId(order.id)}, ${stageInfo(stage).title}, ${subtitle}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: MinTouch }}>
        <StageBadge stage={stage} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText size="headline">Pedido {shortId(order.id)}</AppText>
          <AppText size="subheadline" style={{ color }}>
            {stageInfo(stage).title}
          </AppText>
          <AppText size="footnote" tone="secondary">
            {subtitle}
          </AppText>
        </View>
        <CaretRightIcon size={16} weight="bold" color={colors.textTertiary} />
      </Touchable>
      {next ? (
        <View style={{ flexDirection: 'row' }}>
          <PrimaryButton title={next.label} onPress={onAdvance!} loading={busy} />
        </View>
      ) : null}
    </View>
  );
}
