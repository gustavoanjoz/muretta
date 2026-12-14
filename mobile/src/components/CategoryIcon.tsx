import { Image } from 'expo-image';
import { View } from 'react-native';

import type { Category } from '../data/categories';
import { Radius, useTheme } from '../theme';

/**
 * Ilustração 3D da categoria sobre um quadrado neutro.
 * `overflows`: na Início o objeto sobe 16% e vaza só pela borda de cima (sem sombra).
 */
export function CategoryIcon({ category, size = 64, overflows = false }: { category: Category; size?: number; overflows?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants">
      <View
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: colors.surface,
          borderRadius: Radius.field + 4,
          borderCurve: 'continuous',
        }}
      />
      {/* Máscara que corta laterais e base, mas deixa o topo livre para o objeto vazar. */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          top: overflows ? -size * 0.4 : 0,
          overflow: 'hidden',
          borderBottomLeftRadius: Radius.field + 4,
          borderBottomRightRadius: Radius.field + 4,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}>
        <Image
          source={category.image}
          contentFit="contain"
          style={{
            width: size * 0.86,
            height: size * 0.86,
            marginBottom: size * 0.07,
            transform: overflows ? [{ translateY: -size * 0.16 }] : undefined,
          }}
        />
      </View>
    </View>
  );
}
