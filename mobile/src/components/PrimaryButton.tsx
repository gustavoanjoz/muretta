import { ActivityIndicator } from 'react-native';

import { Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { Touchable } from './Touchable';

type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** "secondary": botão de contorno (M3 outlined / iOS cinza). */
  variant?: 'primary' | 'secondary';
  accessibilityHint?: string;
};

/** Botão principal em pílula laranja, texto branco em negrito (contraste de texto grande). */
export function PrimaryButton({ title, onPress, disabled, loading, variant = 'primary', accessibilityHint }: Props) {
  const { colors } = useTheme();
  const isPrimary = variant === 'primary';
  const inactive = disabled || loading;
  return (
    <Touchable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={{
        flexGrow: 1,
        minHeight: 52,
        paddingHorizontal: Spacing.lg,
        borderRadius: 999,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: isPrimary ? (inactive ? colors.field : colors.brand) : 'transparent',
        borderWidth: isPrimary ? 0 : 1,
        borderColor: colors.separator,
      }}>
      {loading ? (
        <ActivityIndicator color={colors.textSecondary} />
      ) : (
        <AppText weight="bold" style={{ color: isPrimary ? (inactive ? colors.textTertiary : colors.onBrand) : colors.text }}>
          {title}
        </AppText>
      )}
    </Touchable>
  );
}
