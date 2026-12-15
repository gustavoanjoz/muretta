import { View } from 'react-native';

import { type Address, addressFirstLine, addressSecondLine, type PlaceType } from '../state/account';
import { MinTouch, Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { CaretRightIcon, CheckIcon, HammerIcon, HouseIcon, type Icon, MapPinIcon, StorefrontIcon, UserIcon } from './icons';

export const PLACE_ICONS: Record<PlaceType, Icon> = { casa: HouseIcon, obra: HammerIcon, loja: StorefrontIcon, outro: MapPinIcon };

/** Endereço em uma linha de lista: tipo, rua, bairro, referência e quem recebe. */
export function AddressSummary({ address, selected, chevron }: { address: Address; selected?: boolean; chevron?: boolean }) {
  const { colors } = useTheme();
  const PlaceIcon = PLACE_ICONS[address.placeType] ?? MapPinIcon;
  const second = addressSecondLine(address);
  return (
    <View
      accessible
      accessibilityState={selected !== undefined ? { selected } : undefined}
      accessibilityLabel={[address.label, addressFirstLine(address), second, address.reference && `Referência: ${address.reference}`, address.recipientName && `Recebe: ${address.recipientName}`]
        .filter(Boolean)
        .join('. ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, minHeight: MinTouch }}>
      <PlaceIcon size={24} weight="fill" color={colors.textSecondary} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText size="headline">{address.label}</AppText>
        <AppText size="subheadline">{addressFirstLine(address)}</AppText>
        {second ? (
          <AppText size="footnote" tone="secondary">
            {second}
          </AppText>
        ) : null}
        {address.reference ? (
          <AppText size="footnote" tone="secondary">
            Ref.: {address.reference}
          </AppText>
        ) : null}
        {address.recipientName ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <UserIcon size={13} weight="fill" color={colors.textSecondary} />
            <AppText size="footnote" tone="secondary">
              Recebe: {address.recipientName}
            </AppText>
          </View>
        ) : null}
      </View>
      {selected ? <CheckIcon size={20} weight="bold" color={colors.brandText} /> : null}
      {chevron ? <CaretRightIcon size={16} weight="bold" color={colors.textTertiary} /> : null}
    </View>
  );
}
