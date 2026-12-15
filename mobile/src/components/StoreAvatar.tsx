import { Text, View } from 'react-native';

import { parseHex } from '../lib/color';
import { brandFamily, useTheme } from '../theme';

/** Iniciais da loja num círculo na cor dela (enquanto não há logo). */
export function StoreAvatar({ name, color, size = 32, grayscale = false }: { name: string; color?: string; size?: number; grayscale?: boolean }) {
  const { colors } = useTheme();
  const skip = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
  const initials = name
    .split(' ')
    .filter((w) => w && !skip.has(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const fill = grayscale ? colors.textTertiary : parseHex(color);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: fill ?? colors.field,
        borderWidth: 0.5,
        borderColor: colors.separator,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text allowFontScaling={false} style={{ fontFamily: brandFamily.bold, fontSize: size * 0.4, color: fill ? '#FFFFFF' : colors.textSecondary }}>
        {initials}
      </Text>
    </View>
  );
}
