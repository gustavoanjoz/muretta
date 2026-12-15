import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, View } from 'react-native';

import { errorMessage } from '../../api/errors';
import { AppText } from '../../components/AppText';
import { BottomBar, FormRow, FormSection, SummaryRow } from '../../components/Form';
import { WarningIcon } from '../../components/icons';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useStageColor } from '../../components/StageBadge';
import { Touchable } from '../../components/Touchable';
import { formatPhone } from '../../lib/contact';
import { formatMoney } from '../../lib/money';
import { type MerchantOrderDetail, merchantOrderDetail, nextStep, paymentFromAPI, setOrderStage, shortId, type Stage, stageInfo, stageOf, stopStep } from '../../state/merchant';
import { Spacing, useTheme } from '../../theme';

/** Pedido para a loja: itens para separar, endereço, pagamento e ações. */
export default function MerchantOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const [order, setOrder] = useState<MerchantOrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrder(await merchantOrderDetail(id));
      setError(null);
    } catch (e) {
      setError(errorMessage(e, 'Não deu para abrir o pedido.'));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const stage = order ? stageOf(order.status) : 'unknown';
  const stageColor = useStageColor(stage);
  const StageIcon = stageInfo(stage).icon;
  const next = nextStep(stage);
  const stop = stopStep(stage);

  const change = async (to: Stage) => {
    setBusy(true);
    try {
      await setOrderStage(id, to);
    } catch (e) {
      setError(errorMessage(e, 'Não deu para mudar o status.'));
    }
    await load();
    setBusy(false);
  };

  const confirmStop = () =>
    stop &&
    Alert.alert(`${stop.label}?`, 'O cliente vê o pedido como cancelado e o estoque volta para a loja.', [
      { text: 'Voltar', style: 'cancel' },
      { text: stop.label, style: 'destructive', onPress: () => void change(stop.stage) },
    ]);

  const a = order?.deliveryAddress;
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen options={{ title: order ? `Pedido ${shortId(order.id)}` : 'Pedido', headerLargeTitle: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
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
        {!order && !error ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {order && a ? (
          <>
            <FormSection title="Status">
              <FormRow>
                <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' }}>
                  <StageIcon size={20} weight="fill" color={stageColor} />
                  <AppText style={{ color: stageColor }} weight="semibold">
                    {stageInfo(stage).title}
                  </AppText>
                </View>
              </FormRow>
            </FormSection>
            <FormSection title="Itens para separar">
              {order.items.map((item, i) => (
                <SummaryRow key={item.productId} label={`${item.qty} ${item.unit} · ${item.name}`} value={formatMoney(item.unitPriceCents * item.qty)} separator={i < order.items.length - 1} />
              ))}
            </FormSection>
            <FormSection title="Entregar em">
              <FormRow>
                <AppText selectable>
                  {a.street}, {a.number}
                  {a.complement ? ` · ${a.complement}` : ''}
                </AppText>
                <AppText size="footnote" tone="secondary" selectable>
                  {a.district} · {a.city}/{a.state} · CEP {a.cep}
                </AppText>
                {a.reference ? (
                  <AppText size="footnote" tone="secondary">
                    Ref.: {a.reference}
                  </AppText>
                ) : null}
                {a.recipientName ? (
                  <AppText size="footnote" tone="secondary" selectable>
                    Recebe: {a.recipientName}
                    {a.recipientPhone ? ` · ${formatPhone(a.recipientPhone)}` : ''}
                  </AppText>
                ) : null}
              </FormRow>
            </FormSection>
            <FormSection title="Pagamento na entrega">
              <SummaryRow label="Forma" value={paymentFromAPI(order.paymentMethod)} separator />
              {order.changeForCents ? <SummaryRow label="Troco para" value={formatMoney(order.changeForCents)} separator /> : null}
              <SummaryRow label="Subtotal" value={formatMoney(order.subtotalCents)} separator />
              <SummaryRow label="Entrega" value={formatMoney(order.deliveryFeeCents)} separator />
              <SummaryRow label="Total" value={formatMoney(order.totalCents)} bold />
            </FormSection>
            {order.notes ? (
              <FormSection title="Observações do cliente">
                <FormRow>
                  <AppText>{order.notes}</AppText>
                </FormRow>
              </FormSection>
            ) : null}
            {stop ? (
              <Touchable onPress={confirmStop} disabled={busy} accessibilityRole="button" style={{ alignSelf: 'center', padding: Spacing.sm }}>
                <AppText weight="semibold" tone="danger">
                  {stop.label}
                </AppText>
              </Touchable>
            ) : null}
          </>
        ) : null}
      </ScrollView>
      {next ? (
        <BottomBar>
          <PrimaryButton title={next.label} onPress={() => change(next.stage)} loading={busy} />
        </BottomBar>
      ) : null}
    </View>
  );
}
