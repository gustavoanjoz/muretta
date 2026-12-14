import { View, type ViewProps } from 'react-native';

import { Radius, Spacing, useTheme } from '../theme';

/** Cartão neutro com cantos bem arredondados (30% do 60-30-10). */
export function Card({ style, padded = true, ...rest }: ViewProps & { padded?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[
        { backgroundColor: colors.surface, borderRadius: Radius.card, borderCurve: 'continuous', overflow: 'hidden' },
        padded && { padding: Spacing.md },
        style,
      ]}
    />
  );
}
