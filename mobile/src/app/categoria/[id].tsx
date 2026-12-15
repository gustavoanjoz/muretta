import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { EmptyState } from '../../components/EmptyState';
import { MagnifyingGlassIcon } from '../../components/icons';
import { ProductRow } from '../../components/ProductRow';
import { SearchBar } from '../../components/SearchBar';
import { fold } from '../../lib/money';
import { categoryName, useCatalog } from '../../state/catalog';
import { Spacing, useTheme } from '../../theme';

const isAndroid = process.env.EXPO_OS === 'android';

/** Produtos de uma categoria (loja da Início), com busca dentro dela e puxar para atualizar. */
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const products = useCatalog((s) => s.products);
  const isLoading = useCatalog((s) => s.isLoading);
  const [query, setQuery] = useState('');
  const name = categoryName(id);

  // Link direto: carrega o catálogo se ainda não veio.
  useEffect(() => {
    const state = useCatalog.getState();
    if (!state.products.length && !state.isLoading) state.load();
  }, []);

  const shown = useMemo(() => {
    const terms = fold(query).split(/\s+/).filter(Boolean);
    return products.filter((p) => p.categoryId === id && terms.every((t) => fold(`${p.name} ${p.detail}`).includes(t)));
  }, [products, id, query]);

  return (
    <>
      <Stack.Screen
        options={{
          title: name,
          headerSearchBarOptions: isAndroid
            ? undefined
            : { placeholder: `Buscar em ${name}`, onChangeText: (e) => setQuery(e.nativeEvent.text), hideWhenScrolling: false, tintColor: colors.brandText },
        }}
      />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        data={shown}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProductRow product={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 0.5, marginLeft: 88, backgroundColor: colors.separator }} />}
        ListHeaderComponent={isAndroid ? <View style={{ padding: Spacing.md }}><SearchBar value={query} onChangeText={setQuery} placeholder={`Buscar em ${name}`} /></View> : undefined}
        ListEmptyComponent={
          query ? <EmptyState icon={MagnifyingGlassIcon} title="Nada encontrado" message={`Nenhum produto com "${query}" em ${name}.`} /> : undefined
        }
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => useCatalog.getState().load()} colors={[colors.brand]} />}
      />
    </>
  );
}
