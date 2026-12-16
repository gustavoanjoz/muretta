import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { WarningCircleIcon } from './icons';

/** Tela de entrada/cadastro: título grande e conteúdo encostado embaixo (regra de design do app). */
export function AuthScreen({ title, subtitle, error, children }: { title: string; subtitle?: string; error?: string | null; children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: Spacing.md, paddingBottom: insets.bottom + Spacing.md, gap: Spacing.md }}>
        <View style={{ gap: Spacing.sm, marginBottom: Spacing.sm }}>
          <AppText font="brand" weight="extrabold" size="largeTitle" accessibilityRole="header">
            {title}
          </AppText>
          {subtitle ? <AppText tone="secondary">{subtitle}</AppText> : null}
        </View>
        {children}
        {error ? (
          <View style={{ flexDirection: 'row', gap: Spacing.xs, alignItems: 'center' }} accessibilityLiveRegion="polite">
            <WarningCircleIcon size={18} color={colors.dangerText} />
            <AppText size="subheadline" tone="danger" style={{ flex: 1 }}>
              {error}
            </AppText>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
