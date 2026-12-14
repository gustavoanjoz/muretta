import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { MinTouch, Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { CaretRightIcon, type Icon } from './icons';
import { IconBadge } from './IconBadge';

type Props = {
  title: string;
  detail?: string;
  icon?: Icon;
  accent?: boolean;
  onPress?: () => void;
  /** Elemento à direita no lugar da setinha (ex.: marca de seleção). */
  trailing?: ReactNode;
  showsSeparator?: boolean;
};

/** Linha de menu: ícone em círculo + título + detalhe à direita + seta. */
export function ListRow({ title, detail, icon, accent, onPress, trailing, showsSeparator }: Props) {
  const { colors, scheme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      android_ripple={{ color: scheme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        minHeight: MinTouch + 12,
        paddingHorizontal: Spacing.md,
        opacity: pressed && process.env.EXPO_OS === 'ios' ? 0.6 : 1,
      })}>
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
        {trailing !== undefined ? trailing : <CaretRightIcon size={16} weight="bold" color={colors.textTertiary} />}
      </View>
    </Pressable>
  );
}
