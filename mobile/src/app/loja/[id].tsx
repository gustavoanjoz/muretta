import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, View } from 'react-native';

import { errorMessage } from '../../api/errors';
import type { ProductsResponse } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Chip } from '../../components/Chip';
import { EmptyState } from '../../components/EmptyState';
import { ClockIcon, MagnifyingGlassIcon, MopedIcon, ShoppingCartSimpleIcon, StorefrontIcon, WarningCircleIcon, WarningIcon } from '../../components/icons';
import { ProductRow } from '../../components/ProductRow';
import { SearchBar } from '../../components/SearchBar';
import { StoreAvatar } from '../../components/StoreAvatar';
import { parseHex, withAlpha } from '../../lib/color';
import { formatMoney } from '../../lib/money';
import { apiClient } from '../../state/backend';
import { categoryName, useCatalog } from '../../state/catalog';
import { etaText, type Product, productFromAPI, storePlaceLine } from '../../state/models';
import { Spacing, useTheme } from '../../theme';

const isAndroid = process.env.EXPO_OS === 'android';

/** Tela da loja: capa na cor dela, avatar, prazo, taxa e mínimo; produtos com busca e categorias no servidor. */
export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const store = useCatalog((s) => s.knownStores[id]);
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const [fetched, setFetched] = useState(false);

  useEffect(() => {
    if (!store) useCatalog.getState().fetchStore(id).finally(() => setFetched(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const load = useCallback(
    async (offset: number, reset: boolean) => {
      if (!store) return;
      const current = ++requestId.current;
      setLoading(true);
      if (reset) setError(null);
      const client = apiClient();
      try {
        const page = await client.send<ProductsResponse>('GET', `v1/stores/${store.id}/products`, {
          query: { offset, q: query.trim() || undefined, category: categoryId ?? undefined },
        });
        if (current !== requestId.current) return;
        const fresh = page.products.map((p) => productFromAPI(p, store, client));
        useCatalog.getState().remember({ products: fresh });
        setProducts((old) => (reset ? fresh : [...old, ...fresh]));
        setNextOffset(page.nextOffset ?? null);
        if (!query.trim() && !categoryId) setCategoryIds((old) => [...new Set([...old, ...fresh.map((p) => p.categoryId)])]);
      } catch (e) {
        if (current !== requestId.current) return;
        setError(errorMessage(e, 'Não deu para carregar os produtos.'));
        setNextOffset(null);
      } finally {
        if (current === requestId.current) setLoading(false);
      }
    },
    [store, query, categoryId],
  );

  // Recarrega ao mudar busca ou categoria; espera a pessoa parar de digitar.
  useEffect(() => {
    const timer = setTimeout(() => load(0, true), query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  if (!store) {
    return fetched ? <EmptyState icon={StorefrontIcon} title="Loja não encontrada" message="Volte e abra a loja de novo." /> : <ActivityIndicator style={{ marginTop: 120 }} color={colors.textSecondary} />;
  }

  const color = parseHex(store.brandColor) ?? colors.brand;
  const place = storePlaceLine(store);
  const pill = (text: string, Icon: typeof ClockIcon) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.sm, minHeight: 30, borderRadius: 999, backgroundColor: colors.surface }}>
      <Icon size={14} color={colors.text} />
      <AppText size="footnote" weight="semibold">
        {text}
      </AppText>
    </View>
  );

  const header = (
    <View>
      <View style={{ alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingBottom: Spacing.md }}>
        <LinearGradient colors={[color, withAlpha(color, 0)]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 140 }} />
        <View style={{ marginTop: 56, borderRadius: 40, borderWidth: 3, borderColor: colors.canvas }}>
          <StoreAvatar name={store.name} color={store.brandColor} size={72} />
        </View>
        <AppText font="brand" weight="extrabold" size="title2" style={{ textAlign: 'center' }} accessibilityRole="header">
          {store.name}
        </AppText>
        {place ? <AppText size="subheadline" tone="secondary">{place}</AppText> : undefined}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.sm }}>
          {pill(etaText(store), ClockIcon)}
          {pill(store.deliveryFeeCents === 0 ? 'Entrega grátis' : formatMoney(store.deliveryFeeCents), MopedIcon)}
          {store.minOrderCents > 0 ? pill(`Mín. ${formatMoney(store.minOrderCents)}`, ShoppingCartSimpleIcon) : undefined}
        </View>
        {!store.isOpen || !store.deliversHere ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
            <WarningCircleIcon size={16} color={colors.dangerText} />
            <AppText size="footnote" weight="semibold" tone="danger">
              {store.isOpen ? 'Esta loja não entrega no seu endereço' : 'Fechada agora'}
            </AppText>
          </View>
        ) : undefined}
      </View>
      {isAndroid ? (
        <View style={{ paddingHorizontal: Spacing.md }}>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar nesta loja" />
        </View>
      ) : undefined}
      {categoryIds.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}>
          <Chip title="Tudo" selected={categoryId === null} onPress={() => setCategoryId(null)} />
          {categoryIds.map((c) => (
            <Chip key={c} title={categoryName(c)} selected={categoryId === c} onPress={() => setCategoryId(c)} />
          ))}
        </ScrollView>
      ) : undefined}
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: store.name,
          headerLargeTitle: false,
          headerSearchBarOptions: isAndroid
            ? undefined
            : { placeholder: 'Buscar nesta loja', onChangeText: (e) => setQuery(e.nativeEvent.text), hideWhenScrolling: false, tintColor: colors.brandText },
        }}
      />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        data={products}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProductRow product={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 0.5, marginLeft: 88, backgroundColor: colors.separator }} />}
        ListHeaderComponent={header}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (nextOffset !== null && !loading && products.length) load(nextOffset, false);
        }}
        ListFooterComponent={loading ? <ActivityIndicator style={{ padding: Spacing.md }} color={colors.textSecondary} /> : undefined}
        ListEmptyComponent={
          loading ? undefined : error ? (
            <EmptyState icon={WarningIcon} title="Não deu para carregar" message={error} />
          ) : query ? (
            <EmptyState icon={MagnifyingGlassIcon} title="Nada encontrado" message={`Nenhum produto com "${query}" nesta loja.`} />
          ) : undefined
        }
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => load(0, true)} colors={[colors.brand]} />}
      />
    </>
  );
}
