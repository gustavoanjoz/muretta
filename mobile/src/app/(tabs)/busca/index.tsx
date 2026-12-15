import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { AppText } from '../../../components/AppText';
import { CategoryBrowseGrid } from '../../../components/CategoryBrowseGrid';
import { SearchBar } from '../../../components/SearchBar';
import { categories } from '../../../data/categories';
import { useCatalog } from '../../../state/catalog';
import { Spacing, useTheme } from '../../../theme';

const isAndroid = process.env.EXPO_OS === 'android';
const placeholder = 'O que você precisa?';

/**
 * Busca (estilo Spotify). Neste lote só a navegação por categorias; resultados vêm no lote de busca.
 * iPhone: campo de busca nativo na barra (a aba tem papel de busca). Android: barra de busca do M3.
 */
export default function SearchScreen() {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const allCategories = useCatalog((s) => s.allCategories);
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
            <CategoryBrowseGrid categories={allCategories.length ? allCategories : categories} />
          </>
        )}
      </ScrollView>
    </>
  );
}
