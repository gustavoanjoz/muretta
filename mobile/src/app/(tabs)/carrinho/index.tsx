import { Stack, useRouter } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';

import { AppText } from '../../../components/AppText';
import { EmptyState } from '../../../components/EmptyState';
import { BottomBar, FormSection, SummaryRow } from '../../../components/Form';
import { PackageIcon, ShoppingCartIcon } from '../../../components/icons';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { ProductThumbnail } from '../../../components/ProductThumbnail';
import { QuantityStepper } from '../../../components/QuantityStepper';
import { StoreAvatar } from '../../../components/StoreAvatar';
import { Touchable } from '../../../components/Touchable';
import { formatMoney } from '../../../lib/money';
import { type CartItem, cartDeliveryFee, cartSubtotal, useCart } from '../../../state/cart';
import { useCatalog } from '../../../state/catalog';
import { Spacing, useTheme } from '../../../theme';

/** Aba Carrinho: itens de uma loja, quantidades, frete grátis, resumo e "Finalizar pedido". */
export default function CartScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const items = useCart((s) => s.items);
  const store = useCart((s) => s.store);

  if (!items.length || !store) {
    return (
      <>
        <Stack.Screen options={{ title: 'Carrinho', headerRight: undefined }} />
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ flexGrow: 1 }}>
          <EmptyState icon={ShoppingCartIcon} title="Carrinho vazio" message="Adicione produtos pelo Início ou pela Busca." />
        </ScrollView>
      </>
    );
  }

  const subtotal = cartSubtotal(items);
  const fee = cartDeliveryFee(items, store);
  const total = subtotal + fee;
  const freeFrom = store.freeDeliveryOverCents;
  const missingForFree = freeFrom !== undefined ? Math.max(0, freeFrom - subtotal) : 0;
  const missingForMinimum = Math.max(0, store.minOrderCents - subtotal);

  const confirmClear = () =>
    Alert.alert('Limpar o carrinho?', 'Todos os itens saem do carrinho.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Limpar', style: 'destructive', onPress: () => useCart.getState().clear() },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen
        options={{
          title: 'Carrinho',
          headerRight: () => (
            <Touchable onPress={confirmClear} accessibilityRole="button" style={{ paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs }}>
              <AppText weight="semibold" tone="danger">
                Limpar
              </AppText>
            </Touchable>
          ),
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}>
        <Touchable
          onPress={() => {
            useCatalog.getState().remember({ stores: [store] });
            router.push({ pathname: '/loja/[id]', params: { id: store.id } });
          }}
          accessibilityRole="button"
          accessibilityLabel={`Pedido da loja ${store.name}. Ver a loja`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <StoreAvatar name={store.name} color={store.brandColor} size={28} />
          <View style={{ flex: 1 }}>
            <AppText weight="semibold" numberOfLines={1}>
              {store.name}
            </AppText>
            <AppText size="footnote" tone="secondary">
              Entrega em {store.etaMinutes} min
            </AppText>
          </View>
        </Touchable>

        {missingForFree > 0 && freeFrom ? (
          <View style={{ gap: Spacing.sm, padding: Spacing.md, borderRadius: 16, backgroundColor: colors.surface }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
              <PackageIcon size={18} color={colors.textSecondary} />
              <AppText size="subheadline" style={{ flex: 1 }}>
                Faltam {formatMoney(missingForFree)} para o frete grátis
              </AppText>
            </View>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 6, borderRadius: 3, backgroundColor: colors.field, overflow: 'hidden' }}>
              <View style={{ width: `${Math.min(100, (subtotal / freeFrom) * 100)}%`, height: '100%', backgroundColor: colors.success, borderRadius: 3 }} />
            </View>
          </View>
        ) : null}

        <FormSection title="Itens">
          {items.map((item, index) => (
            <CartRow key={item.product.id} item={item} separator={index < items.length - 1} />
          ))}
        </FormSection>

        <FormSection
          title="Resumo"
          footer={missingForMinimum > 0 ? `Faltam ${formatMoney(missingForMinimum)} para o pedido mínimo da loja.` : undefined}
          footerTone="danger">
          <SummaryRow label="Subtotal" value={formatMoney(subtotal)} separator />
          <SummaryRow label="Entrega" value={fee === 0 ? 'Grátis' : formatMoney(fee)} valueTone={fee === 0 ? 'success' : undefined} separator />
          <SummaryRow label="Total" value={formatMoney(total)} bold />
        </FormSection>
      </ScrollView>
      <BottomBar inTab>
        <PrimaryButton
          title={`Finalizar pedido · ${formatMoney(total)}`}
          disabled={missingForMinimum > 0}
          onPress={() => router.push('/checkout')}
        />
      </BottomBar>
    </View>
  );
}

function CartRow({ item, separator }: { item: CartItem; separator: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { product, quantity } = item;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingLeft: Spacing.md }}>
      <Touchable
        onPress={() => {
          const cartStore = useCart.getState().store;
          useCatalog.getState().remember({ products: [product], stores: cartStore ? [cartStore] : [] });
          router.push({ pathname: '/produto/[id]', params: { id: product.id } });
        }}
        accessibilityRole="button"
        accessibilityLabel={`${product.name}, ${formatMoney(product.priceCents * quantity)}`}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm + 2 }}>
        <ProductThumbnail uri={product.imageURL} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText numberOfLines={2}>{product.name}</AppText>
          <AppText size="subheadline" weight="semibold">
            {formatMoney(product.priceCents * quantity)}
          </AppText>
        </View>
      </Touchable>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'stretch',
          paddingRight: Spacing.md,
          borderBottomWidth: 0,
        }}>
        <QuantityStepper value={quantity} min={0} onChange={(q) => useCart.getState().setQuantity(product.id, q)} />
      </View>
      {separator ? <View style={{ position: 'absolute', left: Spacing.md + 48 + Spacing.md, right: 0, bottom: 0, height: 0.5, backgroundColor: colors.separator }} /> : null}
    </View>
  );
}
