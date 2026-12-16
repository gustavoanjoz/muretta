import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSnackbar } from '../state/snackbar';
import { interFamily, Spacing } from '../theme';
import { AppText } from './AppText';
import { BellRingingIcon, CheckCircleIcon, WarningIcon } from './icons';

/** Desenha o aviso atual acima da barra de abas (cápsula escura, ícone na cor do tom, ação opcional). */
export function SnackbarHost() {
  const { current, dismiss } = useSnackbar();
  const insets = useSafeAreaInsets();
  if (!current) return null;
  const tone = { info: '#FFFFFF', success: '#4CD964', error: '#FF736B' }[current.tone];
  const Icon = { info: BellRingingIcon, success: CheckCircleIcon, error: WarningIcon }[current.tone];
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 88, paddingHorizontal: Spacing.md }}>
      <Pressable
        onPress={dismiss}
        accessibilityLiveRegion="polite"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.sm,
          minHeight: 52,
          paddingHorizontal: Spacing.md,
          borderRadius: process.env.EXPO_OS === 'android' ? 4 : 16,
          backgroundColor: process.env.EXPO_OS === 'android' ? '#322F2E' : '#212121',
          elevation: 6,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
        }}>
        <Icon size={20} weight="fill" color={tone} />
        <AppText size="subheadline" weight="medium" numberOfLines={2} style={{ flex: 1, color: '#FFFFFF' }}>
          {current.text}
        </AppText>
        {current.actionTitle ? (
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            onPress={() => {
              current.action?.();
              dismiss();
            }}>
            <AppText size="subheadline" style={{ fontFamily: interFamily.bold, color: '#FF7A45' }}>
              {current.actionTitle}
            </AppText>
          </Pressable>
        ) : null}
      </Pressable>
    </View>
  );
}
