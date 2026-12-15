import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, View } from 'react-native';

import { AppText } from '../components/AppText';
import { CameraIcon, MagnifyingGlassIcon } from '../components/icons';
import { EmptyState } from '../components/EmptyState';
import { ProductRow } from '../components/ProductRow';
import { Touchable } from '../components/Touchable';
import { readPhoto, termsForLabel } from '../lib/visualSearch';
import type { Product } from '../state/models';
import { usePhotoSearch } from '../state/photoSearch';
import { searchLocal } from '../state/search';
import { Spacing, useTheme } from '../theme';

/** Resultado da busca por foto: o que o celular reconheceu (termos tocáveis) e os produtos do catálogo. */
export default function PhotoSearchScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const photoUri = usePhotoSearch((s) => s.photoUri);
  const [reading, setReading] = useState(true);
  const [terms, setTerms] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!photoUri) return;
    let alive = true;
    (async () => {
      const result = await readPhoto(photoUri);
      // Texto da embalagem vale mais: nome e marca escritos são mais certeiros que o formato.
      const found: string[] = [];
      const score = new Map<string, number>();
      const byId = new Map<string, Product>();
      const consider = (term: string, weight: number) => {
        const hits = searchLocal(term);
        if (!hits.length) return;
        if (!found.includes(term)) found.push(term);
        for (const p of hits) {
          byId.set(p.id, p);
          score.set(p.id, (score.get(p.id) ?? 0) + weight);
        }
      };
      for (const word of result.words.slice(0, 40)) {
        consider(word, 3);
        // "parafusos" → "parafuso": o catálogo costuma estar no singular.
        if (word.endsWith('s') && word.length > 4) consider(word.slice(0, -1), 3);
      }
      result.labels.forEach((label, index) => {
        for (const term of termsForLabel(label)) consider(term, Math.max(0.5, 2 - index * 0.15));
      });
      if (!alive) return;
      setTerms(found.slice(0, 8));
      setProducts([...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id]) => byId.get(id)!));
      setReading(false);
    })();
    return () => {
      alive = false;
    };
  }, [photoUri]);

  const headline = reading ? 'Reconhecendo…' : terms[0] ? `Parece ser: ${terms[0]}` : 'Não reconheci';

  return (
    <>
      <Stack.Screen options={{ title: 'Busca por foto', headerLargeTitle: false }} />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={reading ? [] : products}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProductRow product={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 0.5, marginLeft: 88, backgroundColor: colors.separator }} />}
        ListHeaderComponent={
          <View style={{ padding: Spacing.md, gap: Spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
              {photoUri ? <Image source={{ uri: photoUri }} contentFit="cover" style={{ width: 72, height: 72, borderRadius: 12, borderWidth: 0.5, borderColor: colors.separator }} /> : null}
              <View style={{ flex: 1, gap: Spacing.xs }}>
                <AppText font="brand" size="headline">
                  {headline}
                </AppText>
                <AppText size="footnote" tone="secondary">
                  {reading ? 'Olhando a foto e a embalagem…' : 'Toque num termo para buscar por ele.'}
                </AppText>
              </View>
              {reading ? <ActivityIndicator color={colors.textSecondary} /> : null}
            </View>
            {terms.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
                {terms.map((term) => (
                  <Touchable
                    key={term}
                    onPress={() => {
                      usePhotoSearch.getState().setPendingTerm(term);
                      router.back();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Buscar por ${term}`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, minHeight: 36, paddingHorizontal: Spacing.md, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.surface }}>
                    <MagnifyingGlassIcon size={16} color={colors.text} />
                    <AppText size="subheadline" weight="medium">
                      {term}
                    </AppText>
                  </Touchable>
                ))}
              </ScrollView>
            ) : null}
            {!reading && products.length ? (
              <AppText size="footnote" weight="semibold" tone="secondary">
                PODE SER UM DESTES
              </AppText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          reading ? undefined : <EmptyState icon={CameraIcon} title="Não achei esse produto" message="Tente de mais perto, com a embalagem ou o nome virado para a câmera." />
        }
      />
    </>
  );
}
