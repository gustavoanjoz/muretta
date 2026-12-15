import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { CaretRightIcon, ClockIcon, PackageIcon, ShoppingCartIcon, StorefrontIcon } from '../../components/icons';
import { PriceText } from '../../components/PriceText';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProductThumbnail } from '../../components/ProductThumbnail';
import { QuantityStepper } from '../../components/QuantityStepper';
import { StoreAvatar } from '../../components/StoreAvatar';
import { Touchable } from '../../components/Touchable';
import { formatMoney } from '../../lib/money';
import { cartConflicts, useCart } from '../../state/cart';
import { categoryName, useCatalog } from '../../state/catalog';
import { etaText } from '../../state/models';
import { snackbar } from '../../state/snackbar';
import { MinTouch, Spacing, useTheme } from '../../theme';

/** Tela de produto: foto, preço, loja que vende e barra fixa com quantidade e "Adicionar". */
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const product = useCatalog((s) => s.knownProducts[id]);
  const store = useCatalog((s) => (product ? s.knownStores[product.storeId] : undefined));
  const inCart = useCart((s) => s.items.find((i) => i.product.id === id)?.quantity ?? 0);
  const [quantity, setQuantity] = useState(1);

  if (!product || !store) {
    return <EmptyState icon={PackageIcon} title="Produto não encontrado" message="Volte e abra o produto de novo." />;
  }

  const addToCart = () => {
    useCart.getState().add(product, quantity, store);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    snackbar.show(quantity === 1 ? 'Adicionado ao carrinho' : `${quantity} adicionados ao carrinho`, {
      tone: 'success',
      actionTitle: 'Ver carrinho',
      action: () => router.navigate('/carrinho'),
    });
    setQuantity(1);
  };

  const onAdd = () => {
    const cart = useCart.getState();
    if (!cartConflicts(cart, store)) return addToCart();
    // Marketplace: um carrinho é de uma loja só.
    Alert.alert(
      'Começar um carrinho novo?',
      `Seu carrinho tem itens de ${cart.store?.name ?? 'outra loja'}. Cada pedido é de uma loja só; para adicionar de ${store.name}, os itens atuais saem.`,
      [
        { text: 'Manter o carrinho atual', style: 'cancel' },
        {
          text: 'Limpar e adicionar',
          style: 'destructive',
          onPress: () => {
            useCart.getState().clear();
            addToCart();
          },
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen options={{ title: '', headerLargeTitle: false }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: Spacing.md, gap: Spacing.md }}>
        <View style={{ alignItems: 'center' }}>
          <ProductThumbnail uri={product.imageURL} size={280} />
        </View>
        <View style={{ gap: Spacing.xs }}>
          <AppText size="caption" weight="semibold" tone="brand">
            {categoryName(product.categoryId).toUpperCase()}
          </AppText>
          <AppText font="brand" weight="extrabold" size="title2">
            {product.name}
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: Spacing.xs }}>
            <PriceText cents={product.priceCents} size="title" weight="bold" />
            <AppText size="subheadline" tone="secondary">
              por {product.unit}
            </AppText>
          </View>
          {inCart > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
              <ShoppingCartIcon size={16} weight="fill" color={colors.brandText} />
              <AppText size="subheadline" weight="semibold" tone="brand">
                {inCart} no carrinho
              </AppText>
            </View>
          ) : null}
        </View>
        {product.detail ? <AppText tone="secondary">{product.detail}</AppText> : null}
        <Card padded={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md }}>
            <ClockIcon size={18} color={colors.textSecondary} />
            <AppText style={{ flex: 1 }}>Entrega</AppText>
            <AppText tone="secondary">{etaText(store)}</AppText>
          </View>
          <View style={{ height: 0.5, backgroundColor: colors.separator, marginLeft: Spacing.md }} />
          <Touchable
            onPress={() => router.push({ pathname: '/loja/[id]', params: { id: store.id } })}
            accessibilityRole="button"
            accessibilityLabel={`Vendido por ${store.name}. Ver a loja`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, minHeight: MinTouch }}>
            <StorefrontIcon size={18} color={colors.textSecondary} />
            <AppText numberOfLines={1}>Vendido por</AppText>
            <View style={{ flex: 1 }} />
            <StoreAvatar name={store.name} color={store.brandColor} size={22} />
            <AppText numberOfLines={1} style={{ flexShrink: 1 }}>
              {store.name}
            </AppText>
            <CaretRightIcon size={14} weight="bold" color={colors.textTertiary} />
          </Touchable>
        </Card>
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.md,
          padding: Spacing.md,
          paddingBottom: insets.bottom + Spacing.md,
          backgroundColor: colors.surface,
          borderTopWidth: 0.5,
          borderTopColor: colors.separator,
        }}>
        <QuantityStepper value={quantity} onChange={setQuantity} />
        <PrimaryButton title={`Adicionar · ${formatMoney(product.priceCents * quantity)}`} onPress={onAdd} />
      </View>
    </View>
  );
}
