import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { formatMoney } from '../lib/money';
import { etaText, type StoreInfo, storePlaceLine } from '../state/models';
import { MinTouch, Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { CaretRightIcon, ClockIcon, WarningCircleIcon } from './icons';
import { StoreAvatar } from './StoreAvatar';
import { Touchable } from './Touchable';

/** Situação da loja: prazo e taxa, ou fechada / não entrega no endereço. */
export function StoreStatusLine({ store }: { store: StoreInfo }) {
  const { colors } = useTheme();
  if (!store.isOpen || !store.deliversHere) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
        {store.isOpen ? <WarningCircleIcon size={14} color={colors.textSecondary} /> : <ClockIcon size={14} color={colors.textSecondary} />}
        <AppText size="footnote" weight="medium" tone="secondary">
          {store.isOpen ? 'Não entrega no seu endereço' : 'Fechada agora'}
        </AppText>
      </View>
    );
  }
  const free = store.deliveryFeeCents === 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
      <ClockIcon size={14} color={colors.textSecondary} />
      <AppText size="footnote" weight="medium" tone="secondary">
        {etaText(store)} ·{' '}
      </AppText>
      <AppText size="footnote" weight="medium" tone={free ? 'success' : 'secondary'}>
        {free ? 'Entrega grátis' : `Entrega ${formatMoney(store.deliveryFeeCents)}`}
      </AppText>
    </View>
  );
}

/** Linha da lista "Lojas perto de você". */
export function StoreRow({ store }: { store: StoreInfo }) {
  const { colors } = useTheme();
  const router = useRouter();
  const place = storePlaceLine(store);
  return (
    <Touchable
      onPress={() => router.push({ pathname: '/loja/[id]', params: { id: store.id } })}
      accessibilityRole="button"
      accessibilityLabel={[store.name, place, store.isOpen ? (store.deliversHere ? etaText(store) : 'Não entrega no seu endereço') : 'Fechada agora'].filter(Boolean).join(', ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm, minHeight: MinTouch + 20 }}>
      <StoreAvatar name={store.name} color={store.brandColor} size={52} grayscale={!store.isOpen} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText weight="semibold" numberOfLines={1}>
          {store.name}
        </AppText>
        {place ? (
          <AppText size="footnote" tone="secondary" numberOfLines={1}>
            {place}
          </AppText>
        ) : null}
        <StoreStatusLine store={store} />
      </View>
      <CaretRightIcon size={14} weight="bold" color={colors.textTertiary} />
    </Touchable>
  );
}
