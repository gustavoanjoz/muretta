import { type ComponentRef, useEffect, useRef } from 'react';
import { TextInput, View } from 'react-native';

import { Radius, useTheme } from '../theme';
import { AppText } from './AppText';

/**
 * Código de verificação em caixas (regra de design do app): um campo invisível por cima recebe o texto,
 * aceita o preenchimento automático do SMS/e-mail (oneTimeCode no iPhone, sms-otp no Android)
 * e avisa quando completa.
 */
export function OTPField({ value, onChange, length = 6, onComplete }: { value: string; onChange: (v: string) => void; length?: number; onComplete?: (code: string) => void }) {
  const { colors } = useTheme();
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    const t = setTimeout(() => ref.current?.focus(), 300);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {Array.from({ length }, (_, i) => {
        const char = value[i] ?? '';
        const active = i === Math.min(value.length, length - 1);
        return (
          <View
            key={i}
            style={{
              flex: 1,
              aspectRatio: 0.85,
              maxHeight: 64,
              borderRadius: Radius.field,
              borderCurve: 'continuous',
              backgroundColor: colors.surface,
              borderWidth: active ? 2 : 1,
              borderColor: active ? colors.brand : colors.separator,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <AppText font="brand" size="title2">
              {char}
            </AppText>
          </View>
        );
      })}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, length);
          onChange(digits);
          if (digits.length === length) onComplete?.(digits);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={process.env.EXPO_OS === 'android' ? 'sms-otp' : 'one-time-code'}
        maxLength={length}
        caretHidden
        accessibilityLabel={`Código de ${length} números`}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.02, color: 'transparent' }}
      />
    </View>
  );
}
