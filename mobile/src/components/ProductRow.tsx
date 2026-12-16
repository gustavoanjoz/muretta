import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { formatMoney } from '../lib/money';
import type { Product } from '../state/models';
import { MinTouch, Spacing } from '../theme';
import { AppText } from './AppText';
import { PriceText } from './PriceText';
import { ProductThumbnail } from './ProductThumbnail';
import { Touchable } from './Touchable';

/** Linha de produto para listas (categoria, loja, busca). */
export function ProductRow({ product }: { product: Product }) {
  const router = useRouter();
  return (
    <Touchable
      onPress={() => router.push({ pathname: '/produto/[id]', params: { id: product.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatMoney(product.priceCents)}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, minHeight: MinTouch + 16 }}>
      <ProductThumbnail uri={product.imageURL} />
      <View style={{ flex: 1, gap: Spacing.xs }}>
        <AppText numberOfLines={2}>{product.name}</AppText>
        <PriceText cents={product.priceCents} size="subheadline" />
      </View>
    </Touchable>
  );
}
