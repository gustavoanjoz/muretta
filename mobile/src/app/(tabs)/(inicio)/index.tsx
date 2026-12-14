import { Link, Stack } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '../../../components/AppBackground';
import { AppText } from '../../../components/AppText';
import { Card } from '../../../components/Card';
import { CategoryIcon } from '../../../components/CategoryIcon';
import { CaretDownIcon, MapPinIcon, SquaresFourIcon, UserIcon } from '../../../components/icons';
import { Touchable } from '../../../components/Touchable';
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
  // Cada coluna inclui o espaço entre os quadrados, para o nome usar essa largura também:
  // "Ferramentas" não cabe só na largura do quadrado num celular de 360 dp e quebrava no meio da palavra.
  const column = cell + gap;
  const labelStyle = { alignSelf: 'stretch', textAlign: 'center', letterSpacing: -0.2 } as const;
  const pill = process.env.EXPO_OS === 'android' ? colors.field : scheme === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.05)';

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
          {/* Endereço: a escolha chega no lote de conta e endereço; por ora só mostra o estado. */}
          <View style={{ flex: 1, alignItems: 'center' }}>
            <View
              accessible
              accessibilityLabel="Entregar em: endereço não escolhido"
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
              <AppText size="subheadline" weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
                Escolha o endereço
              </AppText>
              <CaretDownIcon size={12} weight="bold" color={colors.text} />
            </View>
          </View>
          <Link href="/conta" asChild>
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="Sua conta"
              style={{
                width: MinTouch,
                height: MinTouch,
                borderRadius: MinTouch / 2,
                overflow: 'hidden',
                backgroundColor: pill,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <UserIcon size={20} weight="bold" color={colors.text} />
            </Touchable>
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
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.lg, paddingHorizontal: Spacing.md - gap / 2, paddingTop: Spacing.sm }}>
            {categories.map((category) => (
              <View key={category.id} accessible accessibilityLabel={category.name} style={{ width: column, alignItems: 'center', gap: Spacing.xs }}>
                <CategoryIcon category={category} size={cell} overflows />
                <AppText size="caption2" weight="medium" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={labelStyle}>
                  {category.name}
                </AppText>
              </View>
            ))}
            <View accessible accessibilityLabel="Todas as categorias" style={{ width: column, alignItems: 'center', gap: Spacing.xs }}>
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
              <AppText size="caption2" weight="medium" style={labelStyle}>
                Todas
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
