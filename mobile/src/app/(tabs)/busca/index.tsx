import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ScrollView, View } from 'react-native';

import { AppText } from '../../../components/AppText';
import { CategoryBrowseGrid } from '../../../components/CategoryBrowseGrid';
import { CategoryIcon } from '../../../components/CategoryIcon';
import { EmptyState } from '../../../components/EmptyState';
import { CameraIcon, MagnifyingGlassIcon } from '../../../components/icons';
import { ProductCard } from '../../../components/ProductCard';
import { ProductRow } from '../../../components/ProductRow';
import { SearchBar } from '../../../components/SearchBar';
import { Touchable } from '../../../components/Touchable';
import { categories as staticCategories } from '../../../data/categories';
import { useCatalog } from '../../../state/catalog';
import type { Product } from '../../../state/models';
import { popularSearches, searchProducts } from '../../../state/search';
import { usePhotoSearch } from '../../../state/photoSearch';
import { MinTouch, Spacing, useTheme } from '../../../theme';

const isAndroid = process.env.EXPO_OS === 'android';
const placeholder = 'O que falta na obra?';

/**
 * Busca no estilo do Spotify: antes de tocar no campo, buscas populares, "Em alta" e categorias em
 * cartões coloridos; campo focado e vazio, sugestões; digitando, resultados (no servidor, com sinônimos).
 * iPhone: campo nativo da barra. Android: barra de busca do M3. Busca por foto pelo ícone de câmera.
 */
export default function SearchScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const catalogCategories = useCatalog((s) => s.categories);
  const products = useCatalog((s) => s.products);
  const pendingTerm = usePhotoSearch((s) => s.pendingTerm);
  const categories = catalogCategories.length ? catalogCategories : staticCategories;
  const trimmed = query.trim();

  const featured = useMemo(() => {
    const seen = new Set<string>();
    return products.filter((p) => !seen.has(p.categoryId) && seen.add(p.categoryId));
  }, [products]);

  // Termo tocado na busca por foto vira a busca do campo.
  useEffect(() => {
    if (pendingTerm) {
      setQuery(pendingTerm);
      usePhotoSearch.getState().setPendingTerm(null);
    }
  }, [pendingTerm]);

  useEffect(() => {
    if (!trimmed) return setResults([]);
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      const found = await searchProducts(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setResults(found);
        setSearching(false);
      }
    }, 300);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [trimmed]);

  const pickPhoto = async (source: 'camera' | 'library') => {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return Alert.alert('Sem acesso à câmera', 'Libere a câmera para o Zé Reboco nos ajustes do celular.');
    }
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const uri = result.assets?.[0]?.uri;
    if (!result.canceled && uri) {
      usePhotoSearch.getState().setPhoto(uri);
      router.push('/busca-foto');
    }
  };

  const askPhoto = () =>
    Alert.alert('Buscar por foto', 'Fotografe a peça ou a embalagem. O reconhecimento acontece no seu celular.', [
      { text: 'Tirar foto', onPress: () => pickPhoto('camera') },
      { text: 'Escolher da galeria', onPress: () => pickPhoto('library') },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  const cameraButton = (
    <Touchable
      borderlessRipple
      onPress={askPhoto}
      accessibilityRole="button"
      accessibilityLabel="Buscar por foto"
      style={{ width: MinTouch, height: MinTouch, alignItems: 'center', justifyContent: 'center' }}>
      <CameraIcon size={24} weight={isAndroid ? 'regular' : 'fill'} color={colors.text} />
    </Touchable>
  );

  const section = (title: string, content: React.ReactNode) => (
    <View style={{ gap: Spacing.sm }}>
      <AppText font="brand" size="title3" accessibilityRole="header" style={{ paddingHorizontal: Spacing.md }}>
        {title}
      </AppText>
      {content}
    </View>
  );

  let body: React.ReactNode;
  if (trimmed) {
    body = (
      <FlatList
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        data={results}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProductRow product={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 0.5, marginLeft: 88, backgroundColor: colors.separator }} />}
        ListEmptyComponent={
          searching ? <ActivityIndicator style={{ padding: Spacing.xl }} color={colors.textSecondary} /> : <EmptyState icon={MagnifyingGlassIcon} title="Nada encontrado" message={`Nenhum produto com "${trimmed}". Tente outra palavra.`} />
        }
        scrollEnabled={false}
      />
    );
  } else if (focused) {
    body = (
      <View>
        <AppText size="footnote" weight="semibold" tone="secondary" style={{ paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.xs }}>
          SUGESTÕES
        </AppText>
        {popularSearches.map((term) => (
          <Touchable key={term} onPress={() => setQuery(term)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: MinTouch + 4, paddingHorizontal: Spacing.md }}>
            <MagnifyingGlassIcon size={20} color={colors.textSecondary} />
            <AppText>{term}</AppText>
          </Touchable>
        ))}
        <AppText size="footnote" weight="semibold" tone="secondary" style={{ paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, paddingBottom: Spacing.xs }}>
          CATEGORIAS
        </AppText>
        {categories.map((c) => (
          <Touchable key={c.id} onPress={() => router.push({ pathname: '/categoria/[id]', params: { id: c.id } })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: MinTouch + 8, paddingHorizontal: Spacing.md }}>
            <CategoryIcon categoryId={c.id} size={32} />
            <AppText>{c.name}</AppText>
          </Touchable>
        ))}
      </View>
    );
  } else {
    body = (
      <View style={{ gap: Spacing.lg, paddingVertical: Spacing.sm }}>
        {section(
          'Buscas populares',
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}>
            {popularSearches.map((term) => (
              <Touchable
                key={term}
                onPress={() => setQuery(term)}
                accessibilityRole="button"
                style={{ minHeight: 36, paddingHorizontal: Spacing.md, justifyContent: 'center', borderRadius: isAndroid ? 8 : 999, overflow: 'hidden', backgroundColor: isAndroid ? 'transparent' : colors.surface, borderWidth: isAndroid ? 1 : 0, borderColor: colors.separator }}>
                <AppText size="subheadline" weight="medium">
                  {term}
                </AppText>
              </Touchable>
            ))}
          </ScrollView>,
        )}
        {featured.length
          ? section(
              'Em alta',
              <FlatList horizontal data={featured} keyExtractor={(p) => p.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.md }} renderItem={({ item }) => <ProductCard product={item} />} />,
            )
          : null}
        {section('Navegar por categorias', <View style={{ paddingHorizontal: Spacing.md }}><CategoryBrowseGrid categories={categories} /></View>)}
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Buscar',
          headerRight: isAndroid ? undefined : () => cameraButton,
          headerSearchBarOptions: isAndroid
            ? undefined
            : {
                placeholder,
                onChangeText: (event) => setQuery(event.nativeEvent.text),
                onFocus: () => setFocused(true),
                onBlur: () => setFocused(false),
                onCancelButtonPress: () => {
                  setQuery('');
                  setFocused(false);
                },
                hideWhenScrolling: false,
                autoCapitalize: 'none',
                tintColor: colors.brandText,
                textColor: colors.text,
              },
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {isAndroid ? (
          <View style={{ padding: Spacing.md, paddingBottom: 0 }}>
            <SearchBar value={query} onChangeText={setQuery} placeholder={placeholder} onFocusChange={setFocused} trailing={cameraButton} />
          </View>
        ) : null}
        {body}
      </ScrollView>
    </>
  );
}
