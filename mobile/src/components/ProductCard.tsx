import { useRouter } from 'expo-router';
import { View } from 'react-native';

import type { Product } from '../state/models';
import { useCatalog } from '../state/catalog';
import { Radius, Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { PriceText } from './PriceText';
import { ProductThumbnail } from './ProductThumbnail';
import { StoreAvatar } from './StoreAvatar';
import { Touchable } from './Touchable';
import { formatMoney } from '../lib/money';

/** Cartão de produto para carrosséis: foto, nome, preço e a loja que vende. */
export function ProductCard({ product }: { product: Product }) {
  const { colors } = useTheme();
  const router = useRouter();
  const store = useCatalog((s) => s.knownStores[product.storeId]);
  return (
    <Touchable
      onPress={() => router.push({ pathname: '/produto/[id]', params: { id: product.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatMoney(product.priceCents)}, ${product.storeName}`}
      style={{ width: 136, padding: Spacing.sm, gap: Spacing.sm, borderRadius: Radius.card, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.surface }}>
      <ProductThumbnail uri={product.imageURL} size={120} />
      <AppText size="subheadline" numberOfLines={3} style={{ minHeight: 60 }}>
        {product.name}
      </AppText>
      <PriceText cents={product.priceCents} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
        <StoreAvatar name={product.storeName} color={store?.brandColor} size={18} />
        <AppText size="caption2" weight="medium" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
          {product.storeName}
        </AppText>
      </View>
    </Touchable>
  );
}
