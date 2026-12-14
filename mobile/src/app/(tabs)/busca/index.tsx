import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AppText } from '../../../components/AppText';
import { CategoryIcon } from '../../../components/CategoryIcon';
import { categories } from '../../../data/categories';
import { Radius, Spacing, useTheme } from '../../../theme';

/** Busca (estilo Spotify). Neste lote só a navegação por categorias; resultados vêm no lote de busca. */
export default function SearchScreen() {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  return (
    <>
      <Stack.Screen
        options={{
          title: 'Busca',
          headerSearchBarOptions: {
            placeholder: 'O que você precisa?',
            onChangeText: (event) => setQuery(event.nativeEvent.text),
            hideWhenScrolling: false,
            tintColor: colors.brandText,
            textColor: colors.text,
          },
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: Spacing.md, gap: Spacing.md }}>
        {query ? (
          <AppText tone="secondary">A busca de produtos chega no próximo lote.</AppText>
        ) : (
          <>
            <AppText font="brand" size="title3">
              Navegar por categorias
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
              {categories.map((category) => (
                <View
                  key={category.id}
                  accessible
                  accessibilityLabel={category.name}
                  style={{
                    width: '48.5%',
                    aspectRatio: 1.4,
                    borderRadius: Radius.card,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: Spacing.sm,
                    padding: Spacing.sm,
                  }}>
                  <CategoryIcon category={category} size={72} />
                  <AppText weight="semibold" size="subheadline" numberOfLines={1}>
                    {category.name}
                  </AppText>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}
