import { LinearGradient } from 'expo-linear-gradient';
import { Link, Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../../components/AppText';
import { type BannerSlide, BannerCarousel } from '../../../components/BannerCarousel';
import { Card } from '../../../components/Card';
import { CategoryIcon } from '../../../components/CategoryIcon';
import { CaretDownIcon, LightningIcon, MapPinIcon, PackageIcon, SquaresFourIcon, UserIcon, WarningCircleIcon } from '../../../components/icons';
import { ProductCard } from '../../../components/ProductCard';
import { StoreRow } from '../../../components/StoreRow';
import { Touchable } from '../../../components/Touchable';
import { homeProjects } from '../../../data/home';
import { formatMoney } from '../../../lib/money';
import { useOrders } from '../../../state/orders';
import { addressFirstLine, useAccount, useSelectedAddress } from '../../../state/account';
import { useOnboarding } from '../../../state/onboarding';
import { UserAvatar } from '../../../components/UserAvatar';
import { useCatalog } from '../../../state/catalog';
import type { Product } from '../../../state/models';
import { snackbar } from '../../../state/snackbar';
import { MinTouch, Radius, Spacing, useTheme } from '../../../theme';

/**
 * Aba Início: topo ZB · endereço · conta sobre o banner laranja; carrossel de banners;
 * categorias 2x5 com "Todas" por último; Para o seu projeto; Destaques; Até R$ 20; Lojas perto de você.
 */
export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const catalog = useCatalog();
  const [refreshing, setRefreshing] = useState(false);

  // Depois da abertura, pede o endereço uma vez (como no SwiftUI).
  useFocusEffect(
    useCallback(() => {
      const { askedLogin, askedAddress, mark } = useOnboarding.getState();
      if (askedLogin && !askedAddress && !useAccount.getState().addresses.length) {
        mark('askedAddress');
        router.push({ pathname: '/conta/endereco', params: { primeiro: '1' } });
      }
    }, [router]),
  );

  // Recarrega lojas e catálogo quando muda o endereço de entrega (ponto no mapa).
  const address = useSelectedAddress();
  const pointKey = address?.lat !== undefined && address.lng !== undefined ? `${address.lat.toFixed(4)},${address.lng.toFixed(4)}` : '';
  useEffect(() => {
    if (address?.lat !== undefined && address.lng !== undefined) void useCatalog.getState().load({ lat: address.lat, lng: address.lng });
    else if (!catalog.store && !catalog.isLoading) void catalog.load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointKey]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await useCatalog.getState().load();
    setRefreshing(false);
    const error = useCatalog.getState().error;
    snackbar.show(error ?? 'Tudo atualizado', { tone: error ? 'error' : 'success' });
  }, []);

  // 5 colunas (2 linhas de 5, a última é "Todas"); 3 com letra bem grande.
  const columns = fontScale > 1.5 ? 3 : 5;
  const gap = Spacing.sm;
  const cell = (width - Spacing.md * 2 - gap * (columns - 1)) / columns;
  // Cada coluna inclui o espaço entre os quadrados, para o nome usar essa largura também
  // ("Ferramentas" não cabe só na largura do quadrado num celular de 360 dp).
  const column = cell + gap;
  const shownCategories = catalog.categories.slice(0, columns * 2 - 1);

  const slides = useMemo<BannerSlide[]>(() => {
    const store = catalog.store;
    const list: BannerSlide[] = [];
    if (store) {
      const promised = new Date(Date.now() + store.etaMinutes * 60000);
      const time = `${String(promised.getHours()).padStart(2, '0')}:${String(promised.getMinutes()).padStart(2, '0')}`;
      list.push({ id: 'prazo', kicker: 'Entrega em', title: `${store.etaMinutes} min`, subtitle: `Pedindo agora, chega até ${time}`, icon: LightningIcon, style: 'ink' });
      list.push(
        store.freeDeliveryOverCents !== undefined
          ? { id: 'frete', kicker: 'Frete grátis', title: `Acima de ${formatMoney(store.freeDeliveryOverCents)}`, subtitle: 'Juntou o material da obra? A entrega é por nossa conta.', icon: PackageIcon, style: 'success' }
          : { id: 'frete', kicker: store.name, title: `Entrega ${formatMoney(store.deliveryFeeCents)}`, subtitle: 'Pagamento na entrega, por Pix ou dinheiro.', icon: PackageIcon, style: 'success' },
      );
    }
    const highlight = catalog.categories.find((c) => c.id === 'tintas') ?? catalog.categories[0];
    if (highlight) list.push({ id: 'categoria', kicker: 'Para a sua obra', title: highlight.name, subtitle: 'Tudo o que falta, sem sair do canteiro.', categoryId: highlight.id, style: 'brand' });
    return list;
  }, [catalog.store, catalog.categories]);

  const featured = useMemo(() => {
    const seen = new Set<string>();
    return catalog.products.filter((p) => !seen.has(p.categoryId) && seen.add(p.categoryId));
  }, [catalog.products]);
  const cheap = useMemo(() => catalog.products.filter((p) => p.priceCents <= 2000).sort((a, b) => a.priceCents - b.priceCents).slice(0, 12), [catalog.products]);
  // "Peça de novo": produtos de pedidos já entregues que ainda estão no catálogo (mais recentes primeiro).
  const orders = useOrders((s) => s.orders);
  const reorder = useMemo(() => {
    const available = new Map(catalog.products.map((p) => [p.id, p]));
    const seen = new Set<string>();
    return orders
      .filter((o) => o.status === 'delivered')
      .flatMap((o) => o.items)
      .map((i) => available.get(i.product.id))
      .filter((p): p is Product => !!p && !seen.has(p.id) && !!seen.add(p.id))
      .slice(0, 10);
  }, [orders, catalog.products]);
  const projects = homeProjects.filter((p) => catalog.categories.some((c) => c.id === p.categoryId));

  const pill = 'rgba(255,255,255,0.2)';
  const labelStyle = { alignSelf: 'stretch', textAlign: 'center', letterSpacing: -0.2 } as const;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen options={{ headerShown: false, title: 'Início' }} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: Spacing.xl, gap: Spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#FFFFFF" colors={[colors.brand]} progressViewOffset={insets.top} />}
        onScroll={(e) => {
          const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
          if (layoutMeasurement.height + contentOffset.y > contentSize.height - 600) catalog.loadMoreNearby();
        }}
        scrollEventThrottle={250}>
        {/* Banner laranja do topo, que se apaga até a cor do fundo. */}
        <View style={{ paddingTop: insets.top + Spacing.sm, gap: Spacing.md }}>
          <LinearGradient
            colors={[colors.brandDeep, colors.brand, colors.brand, colors.canvas]}
            locations={[0, 0.45, 0.62, 1]}
            style={{ position: 'absolute', left: 0, right: 0, top: -600, bottom: 0 }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md }}>
            <AppText font="brand" weight="extrabold" size="title2" tone="onBrand" accessibilityRole="header" accessibilityLabel="Zé Reboco">
              ZB
            </AppText>
            {/* Endereço de entrega: abre a escolha (ou o mapa, se ainda não há endereço). */}
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Touchable
                onPress={() => router.push(address ? '/conta/enderecos' : '/conta/endereco')}
                accessibilityRole="button"
                accessibilityLabel={address ? `Entregar em ${address.label}, ${addressFirstLine(address)}. Trocar endereço` : 'Escolher o endereço de entrega'}
                style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, minHeight: MinTouch, paddingHorizontal: Spacing.md, borderRadius: Radius.pill, overflow: 'hidden', backgroundColor: pill, maxWidth: '100%' }}>
                <MapPinIcon size={16} weight="fill" color="#FFFFFF" />
                <AppText size="subheadline" weight="semibold" tone="onBrand" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {address ? addressFirstLine(address) : 'Escolha o endereço'}
                </AppText>
                <CaretDownIcon size={12} weight="bold" color="#FFFFFF" />
              </Touchable>
            </View>
            <Link href="/conta" asChild>
              <Touchable
                accessibilityRole="button"
                accessibilityLabel="Sua conta"
                style={{ width: MinTouch, height: MinTouch, borderRadius: MinTouch / 2, overflow: 'hidden', backgroundColor: pill, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' }}>
                <UserAvatar size={MinTouch - 3} onBrand />
              </Touchable>
            </Link>
          </View>
          {slides.length ? <BannerCarousel slides={slides} /> : <View style={{ height: 120 }} />}
        </View>

        {catalog.isLoading && !catalog.products.length ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {catalog.error ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md }}>
            <WarningCircleIcon size={18} color={colors.dangerText} />
            <AppText size="subheadline" tone="secondary" style={{ flex: 1 }}>
              {catalog.error}
            </AppText>
          </View>
        ) : null}

        {/* Categorias em 2x5, "Todas" por último. */}
        {shownCategories.length ? (
          <View style={{ gap: Spacing.sm }}>
            <SectionTitle title="Categorias" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.md, paddingHorizontal: Spacing.md - gap / 2, paddingTop: Spacing.sm }}>
              {shownCategories.map((category) => (
                <Touchable
                  key={category.id}
                  onPress={() => router.push({ pathname: '/categoria/[id]', params: { id: category.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={category.name}
                  style={{ width: column, alignItems: 'center', gap: Spacing.xs }}>
                  <CategoryIcon categoryId={category.id} size={cell} overflows />
                  <AppText size="caption2" weight="medium" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={labelStyle}>
                    {category.name}
                  </AppText>
                </Touchable>
              ))}
              <Touchable onPress={() => router.push('/categorias')} accessibilityRole="button" accessibilityLabel="Todas as categorias" style={{ width: column, alignItems: 'center', gap: Spacing.xs }}>
                <View style={{ width: cell, height: cell, borderRadius: Radius.field + 4, borderCurve: 'continuous', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <SquaresFourIcon size={cell * 0.42} weight="fill" color={colors.textSecondary} />
                </View>
                <AppText size="caption2" weight="medium" style={labelStyle}>
                  Todas
                </AppText>
              </Touchable>
            </View>
          </View>
        ) : null}

        {reorder.length ? <ProductCarousel title="Peça de novo" products={reorder} /> : null}

        {projects.length ? (
          <View style={{ gap: Spacing.md }}>
            <SectionTitle title="Para o seu projeto" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.md }}>
              {projects.map((project) => (
                <Touchable
                  key={project.id}
                  onPress={() => router.push({ pathname: '/categoria/[id]', params: { id: project.categoryId } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${project.title}. ${project.subtitle}`}
                  style={{ borderRadius: Radius.card, overflow: 'hidden' }}>
                  <Card style={{ width: 150, height: 170, gap: Spacing.sm }}>
                    <CategoryIcon categoryId={project.categoryId} size={48} />
                    <View style={{ flex: 1 }} />
                    <AppText font="brand" weight="bold" size="headline" numberOfLines={2}>
                      {project.title}
                    </AppText>
                    <AppText size="caption" tone="secondary" numberOfLines={2}>
                      {project.subtitle}
                    </AppText>
                  </Card>
                </Touchable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <ProductCarousel title="Destaques" products={featured} />
        <ProductCarousel title="Até R$ 20" products={cheap} />

        {catalog.nearby.length ? (
          <View style={{ paddingHorizontal: Spacing.md, gap: Spacing.xs }}>
            <SectionTitle title="Lojas perto de você" inset={false} />
            {catalog.nearby.map((store, i) => (
              <View key={store.id} style={{ borderBottomWidth: i < catalog.nearby.length - 1 ? 0.5 : 0, borderBottomColor: colors.separator, marginLeft: 0 }}>
                <StoreRow store={store} />
              </View>
            ))}
            {catalog.isLoadingNearby ? <ActivityIndicator style={{ padding: Spacing.md }} color={colors.textSecondary} /> : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function SectionTitle({ title, inset = true }: { title: string; inset?: boolean }) {
  return (
    <AppText font="brand" size="title3" accessibilityRole="header" style={inset ? { paddingHorizontal: Spacing.md } : undefined}>
      {title}
    </AppText>
  );
}

function ProductCarousel({ title, products }: { title: string; products: Product[] }) {
  if (!products.length) return null;
  return (
    <View style={{ gap: Spacing.md }}>
      <SectionTitle title={title} />
      <FlatList
        horizontal
        data={products}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.md }}
        renderItem={({ item }) => <ProductCard product={item} />}
      />
    </View>
  );
}
