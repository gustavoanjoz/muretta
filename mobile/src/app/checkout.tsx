import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { errorMessage } from '../api/errors';
import { AppText } from '../components/AppText';
import { BottomBar, ChoiceRow, FormRow, FormSection, SummaryRow, SwitchRow, TextField } from '../components/Form';
import {
  CarIcon,
  ClockCountdownIcon,
  ClockIcon,
  CreditCardIcon,
  MinusCircleIcon,
  MoneyIcon,
  PhoneIcon,
  PlusIcon,
  QrCodeIcon,
  ArrowsClockwiseIcon,
  ScooterIcon,
  UserCircleIcon,
  WarningCircleIcon,
  WarningIcon,
} from '../components/icons';
import { PrimaryButton } from '../components/PrimaryButton';
import { Touchable } from '../components/Touchable';
import { AddressSummary } from '../components/AddressSummary';
import { centsFromMoney } from '../lib/masks';
import { formatMoney } from '../lib/money';
import { ensureRemoteAddress, useSelectedAddress } from '../state/account';
import { useBackend } from '../state/backend';
import { cartCount, cartDeliveryFee, cartSubtotal, useCart } from '../state/cart';
import { clock, PAYMENT_METHODS, type PaymentMethod, problemMessage, SUBSTITUTIONS, type SubstitutionPolicy, vehicleTitle } from '../state/delivery';
import { type Quote, quoteOrder, useOrders } from '../state/orders';
import { MinTouch, Spacing, useTheme } from '../theme';

const PAYMENT_ICONS = { pix: QrCodeIcon, card: CreditCardIcon, cash: MoneyIcon } as const;
const SUBSTITUTION_ICONS = { call: PhoneIcon, similar: ArrowsClockwiseIcon, remove: MinusCircleIcon } as const;

/** Finalizar pedido: prazo, endereço, substituição, pagamento e resumo (igual ao CheckoutView do SwiftUI). */
export default function CheckoutScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const items = useCart((s) => s.items);
  const store = useCart((s) => s.store);
  const address = useSelectedAddress();
  const token = useBackend((s) => s.token);

  const [notes, setNotes] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('pix');
  const [needsChange, setNeedsChange] = useState(false);
  const [changeFor, setChangeFor] = useState('');
  const [substitution, setSubstitution] = useState<SubstitutionPolicy>('call');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [placing, setPlacing] = useState(false);

  const subtotal = cartSubtotal(items);
  const fee = quote?.deliveryFeeCents ?? cartDeliveryFee(items, store);
  const total = quote?.totalCents ?? subtotal + fee;
  const missingForMinimum = store ? Math.max(0, store.minOrderCents - subtotal) : 0;
  const changeForCents = payment === 'cash' && needsChange ? centsFromMoney(changeFor) : null;
  const changeError =
    payment === 'cash' && needsChange && changeFor
      ? changeForCents === null
        ? 'Digite o valor da nota, por exemplo R$ 200,00.'
        : changeForCents < total
          ? 'O troco precisa ser maior que o total.'
          : null
      : null;

  // A cotação muda quando itens, endereço ou login mudam.
  const quoteKey = useMemo(
    () => `${items.map((i) => `${i.product.id}x${i.quantity}`).join(',')}|${address?.id ?? ''}|${token ? 1 : 0}|${store?.id ?? ''}`,
    [items, address?.id, token, store?.id],
  );

  useEffect(() => {
    setQuoteError(null);
    if (!token || !address || !store || !items.length) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    setQuoting(true);
    (async () => {
      try {
        const remote = await ensureRemoteAddress(address);
        if (controller.signal.aborted || !remote.remoteId) return;
        const result = await quoteOrder(items, remote.remoteId, store.id, controller.signal);
        if (!controller.signal.aborted) setQuote(result);
      } catch (e) {
        if (controller.signal.aborted) return;
        setQuote(null);
        setQuoteError(errorMessage(e, 'Não deu para calcular o prazo.'));
      } finally {
        if (!controller.signal.aborted) setQuoting(false);
      }
    })();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey]);

  const canPlace =
    !!items.length &&
    !!address &&
    !!token &&
    !placing &&
    missingForMinimum === 0 &&
    !changeError &&
    !(payment === 'cash' && needsChange && changeForCents === null) &&
    (quote?.problems.length ?? 0) === 0;

  const placeTitle = quote?.promisedAt ? `Pedir · chega até ${clock(quote.promisedAt)} · ${formatMoney(total)}` : `Fazer pedido · ${formatMoney(total)}`;

  const placeOrder = async () => {
    if (!address || !store) return;
    setPlacing(true);
    try {
      const remote = await ensureRemoteAddress(address);
      const order = await useOrders.getState().place({
        items,
        address: remote,
        notes: notes.trim(),
        payment,
        changeForCents: changeForCents ?? undefined,
        substitution,
        storeId: store.id,
        storeName: store.name,
      });
      useCart.getState().clear();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.dismissAll();
      router.navigate({ pathname: '/pedidos/[id]', params: { id: order.id } });
    } catch (e) {
      Alert.alert('Não deu para fazer o pedido', errorMessage(e, 'Tente de novo em instantes.'));
    } finally {
      setPlacing(false);
    }
  };

  const VehicleIcon = quote?.vehicle === 'carro' ? CarIcon : ScooterIcon;

  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen
        options={{
          title: 'Finalizar pedido',
          headerLargeTitle: false,
          headerLeft:
            process.env.EXPO_OS === 'ios'
              ? () => (
                  <Touchable onPress={() => router.back()} accessibilityRole="button" style={{ paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs }}>
                    <AppText tone="brand">Cancelar</AppText>
                  </Touchable>
                )
              : undefined,
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}>
        <FormSection footer={'Se passar do horário, use "Reportar problema" no pedido. A loja vê na hora.'}>
          {quote?.promisedAt ? (
            <FormRow icon={ClockCountdownIcon} tone="brand" separator={!!quote.vehicle || quote.problems.length > 0}>
              <AppText font="brand" size="title3" accessibilityLabel={`Chega até ${clock(quote.promisedAt)}`}>
                Chega até {clock(quote.promisedAt)}
              </AppText>
            </FormRow>
          ) : quoting ? (
            <FormRow icon={ClockIcon}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppText style={{ flex: 1 }}>Calculando o prazo</AppText>
                <ActivityIndicator color={colors.textSecondary} />
              </View>
            </FormRow>
          ) : (
            <FormRow icon={ClockIcon}>
              <AppText>Entrega em {store?.etaMinutes ?? 40} min</AppText>
            </FormRow>
          )}
          {quote?.vehicle ? (
            <FormRow icon={VehicleIcon} separator={quote.problems.length > 0}>
              <AppText tone="secondary">{vehicleTitle(quote.vehicle)}</AppText>
            </FormRow>
          ) : null}
          {quote?.problems.map((p, i) => (
            <FormRow key={p} icon={WarningIcon} tone="danger" separator={i < quote.problems.length - 1}>
              <AppText tone="danger">{problemMessage(p)}</AppText>
            </FormRow>
          ))}
          {quoteError ? (
            <FormRow icon={WarningCircleIcon} tone="danger">
              <AppText tone="danger">{quoteError}</AppText>
            </FormRow>
          ) : null}
        </FormSection>

        <FormSection
          title="Endereço de entrega"
          footerTone={!token || missingForMinimum > 0 ? 'danger' : 'secondary'}
          footer={
            !token
              ? undefined
              : missingForMinimum > 0
                ? `Faltam ${formatMoney(missingForMinimum)} para o pedido mínimo da loja.`
                : `${store?.name ?? ''} · entrega em ${store?.etaMinutes ?? 40} min`
          }>
          {address ? (
            <Touchable
              onPress={() => router.push('/conta/enderecos')}
              accessibilityRole="button"
              accessibilityHint="Troca o endereço de entrega"
              style={{ borderBottomWidth: 0.5, borderBottomColor: colors.separator }}>
              <AddressSummary address={address} chevron />
            </Touchable>
          ) : (
            <Touchable onPress={() => router.push('/conta/endereco')} accessibilityRole="button" style={{ borderBottomWidth: 0.5, borderBottomColor: colors.separator }}>
              <FormRow icon={PlusIcon} tone="brand">
                <AppText tone="brand" weight="semibold">
                  Adicionar endereço
                </AppText>
              </FormRow>
            </Touchable>
          )}
          <View style={{ padding: Spacing.sm }}>
            <TextField value={notes} onChangeText={setNotes} placeholder="Observações para o entregador (opcional)" multiline maxLength={300} />
          </View>
        </FormSection>

        {!token ? (
          <View style={{ gap: Spacing.sm, padding: Spacing.md, borderRadius: 16, backgroundColor: colors.surface }}>
            <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' }}>
              <UserCircleIcon size={22} color={colors.dangerText} />
              <AppText tone="danger" style={{ flex: 1 }}>
                Entre na sua conta para fazer pedidos.
              </AppText>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <PrimaryButton title="Entrar ou criar conta" variant="secondary" onPress={() => router.push('/entrar')} />
            </View>
          </View>
        ) : null}

        <FormSection title="Se faltar algum item">
          {SUBSTITUTIONS.map((s, i) => (
            <ChoiceRow
              key={s.id}
              title={s.title}
              detail={s.detail}
              icon={SUBSTITUTION_ICONS[s.id]}
              selected={substitution === s.id}
              onPress={() => setSubstitution(s.id)}
              separator={i < SUBSTITUTIONS.length - 1}
            />
          ))}
        </FormSection>

        <FormSection title="Pagamento na entrega" footer={changeError ?? undefined} footerTone="danger">
          {PAYMENT_METHODS.map((m, i) => (
            <ChoiceRow
              key={m.id}
              title={m.title}
              icon={PAYMENT_ICONS[m.id]}
              selected={payment === m.id}
              onPress={() => setPayment(m.id)}
              separator={i < PAYMENT_METHODS.length - 1 || payment === 'cash'}
            />
          ))}
          {payment === 'cash' ? <SwitchRow title="Precisa de troco?" value={needsChange} onValueChange={setNeedsChange} separator={needsChange} /> : null}
          {payment === 'cash' && needsChange ? (
            <View style={{ padding: Spacing.sm }}>
              <TextField
                label="Troco para quanto?"
                value={changeFor}
                onChangeText={setChangeFor}
                mask="money"
                placeholder="R$ 0,00"
                keyboardType="number-pad"
                error={changeError}
              />
            </View>
          ) : null}
        </FormSection>

        <FormSection title="Resumo">
          <SummaryRow label="Itens" value={String(cartCount(items))} separator />
          <SummaryRow label="Subtotal" value={formatMoney(subtotal)} separator />
          <SummaryRow label="Entrega" value={fee === 0 ? 'Grátis' : formatMoney(fee)} valueTone={fee === 0 ? 'success' : undefined} separator />
          <SummaryRow label="Total" value={formatMoney(total)} bold />
        </FormSection>
        <View style={{ height: MinTouch }} />
      </ScrollView>
      <BottomBar>
        <PrimaryButton title={placeTitle} onPress={placeOrder} disabled={!canPlace} loading={placing} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
