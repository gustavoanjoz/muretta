import type { ReactNode } from 'react';
import { View } from 'react-native';

import { MinTouch, Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { CaretRightIcon, type Icon } from './icons';
import { IconBadge } from './IconBadge';
import { Touchable } from './Touchable';

type Props = {
  title: string;
  detail?: string;
  icon?: Icon;
  accent?: boolean;
  onPress?: () => void;
  /** Elemento à direita no lugar da setinha (ex.: marca de seleção). Sem onPress, a linha não mostra seta. */
  trailing?: ReactNode;
  showsSeparator?: boolean;
};

/** Linha de menu: ícone em círculo + título + detalhe à direita + seta. */
export function ListRow({ title, detail, icon, accent, onPress, trailing, showsSeparator }: Props) {
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        minHeight: MinTouch + 8,
        paddingHorizontal: Spacing.md,
      }}>
      {icon ? <IconBadge icon={icon} accent={accent} /> : null}
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'stretch',
          gap: Spacing.sm,
          borderBottomWidth: showsSeparator ? 0.5 : 0,
          borderBottomColor: colors.separator,
        }}>
        <AppText style={{ flex: 1 }} weight="medium">
          {title}
        </AppText>
        {detail ? <AppText tone="secondary">{detail}</AppText> : null}
        {trailing !== undefined ? trailing : onPress ? <CaretRightIcon size={16} weight="bold" color={colors.textTertiary} /> : null}
      </View>
    </Touchable>
  );
}
