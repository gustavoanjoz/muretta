import { Link, Stack } from 'expo-router';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '../../../components/AppBackground';
import { AppText } from '../../../components/AppText';
import { Card } from '../../../components/Card';
import { CategoryIcon } from '../../../components/CategoryIcon';
import { CaretDownIcon, MapPinIcon, SquaresFourIcon, UserIcon } from '../../../components/icons';
import { categories } from '../../../data/categories';
import { MinTouch, Radius, Spacing, useTheme } from '../../../theme';

/** Aba Início: topo com ZB, endereço e conta; destaque; categorias em 2x5 com "Todas" por último. */
export default function HomeScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  // 5 colunas (2 linhas de 5, a última é "Todas"); 3 com letra bem grande.
  const columns = fontScale > 1.5 ? 3 : 5;
  const gap = Spacing.sm;
  const cell = (width - Spacing.md * 2 - gap * (columns - 1)) / columns;
  const pill = scheme === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.05)';

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ headerShown: false, title: 'Início' }} />
      <AppBackground />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + Spacing.sm, paddingBottom: Spacing.xl, gap: Spacing.lg }}>
        {/* ZB · endereço · conta */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md }}>
          <AppText font="brand" weight="extrabold" size="title2" accessibilityRole="header" accessibilityLabel="Zé Reboco">
            ZB
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Entregar em: endereço não escolhido"
            accessibilityHint="O endereço de entrega chega no lote de conta e endereço"
            style={{ flex: 1, alignItems: 'center' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.xs,
                minHeight: MinTouch,
                paddingHorizontal: Spacing.md,
                borderRadius: Radius.pill,
                backgroundColor: pill,
                maxWidth: '100%',
              }}>
              <MapPinIcon size={16} weight="fill" color={colors.text} />
              <AppText size="subheadline" weight="semibold" numberOfLines={1}>
                Escolha o endereço
              </AppText>
              <CaretDownIcon size={12} weight="bold" color={colors.text} />
            </View>
          </Pressable>
          <Link href="/conta" asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sua conta"
              style={{
                width: MinTouch,
                height: MinTouch,
                borderRadius: MinTouch / 2,
                backgroundColor: pill,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <UserIcon size={20} weight="bold" color={colors.text} />
            </Pressable>
          </Link>
        </View>

        {/* Destaque (o carrossel de banners vem no lote de catálogo). */}
        <View style={{ paddingHorizontal: Spacing.md }}>
          <Card style={{ gap: Spacing.xs, paddingVertical: Spacing.lg }}>
            <AppText size="footnote" weight="semibold" tone="brand">
              ENTREGA RÁPIDA
            </AppText>
            <AppText font="brand" weight="extrabold" size="title">
              Material de obra em minutos
            </AppText>
            <AppText tone="secondary">Parafuso, tinta, fita, lâmpada: as lojas do bairro levam até a sua casa.</AppText>
          </Card>
        </View>

        {/* Categorias em 2x5, "Todas" por último. */}
        <View style={{ gap: Spacing.md }}>
          <AppText font="brand" size="title3" style={{ paddingHorizontal: Spacing.md }} accessibilityRole="header">
            Categorias
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap, rowGap: Spacing.lg, paddingHorizontal: Spacing.md, paddingTop: Spacing.sm }}>
            {categories.map((category) => (
              <View key={category.id} accessible accessibilityRole="button" accessibilityLabel={category.name} style={{ width: cell, alignItems: 'center', gap: Spacing.xs }}>
                <CategoryIcon category={category} size={cell} overflows />
                <AppText size="caption" weight="medium" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={{ textAlign: 'center' }}>
                  {category.name}
                </AppText>
              </View>
            ))}
            <View accessible accessibilityRole="button" accessibilityLabel="Todas as categorias" style={{ width: cell, alignItems: 'center', gap: Spacing.xs }}>
              <View
                style={{
                  width: cell,
                  height: cell,
                  borderRadius: Radius.field + 4,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <SquaresFourIcon size={cell * 0.42} weight="fill" color={colors.textSecondary} />
              </View>
              <AppText size="caption" weight="medium" style={{ textAlign: 'center' }}>
                Todas
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
