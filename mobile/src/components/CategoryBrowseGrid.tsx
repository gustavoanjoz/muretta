import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { browseColor } from '../data/home';
import { categoryImage } from '../data/categories';
import type { CatalogCategory } from '../state/catalog';
import { Radius, Spacing } from '../theme';
import { AppText } from './AppText';
import { SquaresFourIcon } from './icons';
import { Touchable } from './Touchable';

/**
 * Cartões de categoria (Busca e "Todas"): cor chapada, ícone 3D grande no centro e o nome
 * centralizado embaixo. Duas colunas; uma com letra muito grande.
 */
export function CategoryBrowseGrid({ categories, horizontalPadding = Spacing.md }: { categories: CatalogCategory[]; horizontalPadding?: number }) {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const columns = fontScale > 1.6 ? 1 : 2;
  const cardWidth = (width - horizontalPadding * 2 - Spacing.md * (columns - 1)) / columns;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md }}>
      {categories.map((category) => {
        const image = categoryImage(category.id);
        return (
          <Touchable
            key={category.id}
            onPress={() => router.push({ pathname: '/categoria/[id]', params: { id: category.id } })}
            accessibilityRole="button"
            accessibilityLabel={category.name}
            style={{
              width: cardWidth,
              alignItems: 'center',
              gap: Spacing.xs,
              paddingVertical: Spacing.md,
              paddingHorizontal: Spacing.sm,
              borderRadius: Radius.card,
              borderCurve: 'continuous',
              overflow: 'hidden',
              backgroundColor: browseColor(category.id),
            }}>
            {image === undefined ? (
              <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
                <SquaresFourIcon size={36} weight="fill" color="#FFFFFF" />
              </View>
            ) : (
              <Image source={image} contentFit="contain" style={{ width: 64, height: 64 }} />
            )}
            <AppText font="brand" weight="bold" size="headline" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: '#FFFFFF' }}>
              {category.name}
            </AppText>
          </Touchable>
        );
      })}
    </View>
  );
}
