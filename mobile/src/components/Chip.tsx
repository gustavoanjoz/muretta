import { Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { CheckIcon } from './icons';
import { Touchable } from './Touchable';

/**
 * Filtro em pílula. iPhone: pílula escura quando selecionado (como no app SwiftUI).
 * Android: chip de filtro do M3 (contorno, e preenchido com marca de seleção quando ativo).
 */
export function Chip({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const isAndroid = process.env.EXPO_OS === 'android';
  const background = isAndroid ? (selected ? colors.navIndicator : 'transparent') : selected ? colors.text : colors.surface;
  const textColor = isAndroid ? colors.text : selected ? colors.canvas : colors.text;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        minHeight: isAndroid ? 32 : 34,
        paddingHorizontal: isAndroid ? 12 : Spacing.md,
        borderRadius: isAndroid ? 8 : 999,
        overflow: 'hidden',
        backgroundColor: background,
        borderWidth: isAndroid && !selected ? 1 : 0,
        borderColor: colors.separator,
        marginVertical: isAndroid ? 8 : 5,
      }}>
      {isAndroid && selected ? <CheckIcon size={16} weight="bold" color={colors.text} /> : null}
      <AppText size="subheadline" weight="medium" style={{ color: textColor }}>
        {title}
      </AppText>
    </Touchable>
  );
}
