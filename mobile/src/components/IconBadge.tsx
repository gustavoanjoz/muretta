import { View } from 'react-native';

import { useTheme } from '../theme';
import type { Icon } from './icons';

/** Ícone de lista dentro de um círculo suave. `accent` usa o laranja (um por bloco, no máximo). */
export function IconBadge({ icon: IconComponent, accent = false, size = 36 }: { icon: Icon; accent?: boolean; size?: number }) {
  const { colors, scheme } = useTheme();
  const background = accent
    ? 'rgba(255, 69, 0, 0.14)'
    : scheme === 'dark'
      ? 'rgba(255, 255, 255, 0.10)'
      : 'rgba(0, 0, 0, 0.05)';
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>
      <IconComponent size={size * 0.55} weight="fill" color={accent ? colors.brandText : colors.text} />
    </View>
  );
}
