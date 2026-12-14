import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { AppText } from '../../../components/AppText';
import { CategoryIcon } from '../../../components/CategoryIcon';
import { SearchBar } from '../../../components/SearchBar';
import { categories } from '../../../data/categories';
import { Radius, Spacing, useTheme } from '../../../theme';

const isAndroid = process.env.EXPO_OS === 'android';
const placeholder = 'O que você precisa?';

/**
 * Busca (estilo Spotify). Neste lote só a navegação por categorias; resultados vêm no lote de busca.
 * iPhone: campo de busca nativo na barra (a aba tem papel de busca). Android: barra de busca do M3.
 */
export default function SearchScreen() {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const { width } = useWindowDimensions();
  // Duas colunas exatas (porcentagem + gap estourava a linha em algumas larguras).
  const cardWidth = (width - Spacing.md * 2 - Spacing.sm) / 2;
  return (
    <>
      <Stack.Screen
        options={{
          title: 'Busca',
          headerSearchBarOptions: isAndroid
            ? undefined
            : {
                placeholder,
                onChangeText: (event) => setQuery(event.nativeEvent.text),
                hideWhenScrolling: false,
                tintColor: colors.brandText,
                textColor: colors.text,
              },
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: Spacing.md, gap: Spacing.md }}>
        {isAndroid ? <SearchBar value={query} onChangeText={setQuery} placeholder={placeholder} /> : null}
        {query.trim() ? (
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
                    width: cardWidth,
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
