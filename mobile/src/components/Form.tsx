import type { ComponentRef, ReactNode, Ref } from 'react';
import { Switch, TextInput, type TextInputProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaView as ScreensSafeAreaView } from 'react-native-screens/experimental';

import { applyMask, type MaskKind } from '../lib/masks';
import { MinTouch, Radius, Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { CheckIcon, type Icon } from './icons';
import { Touchable } from './Touchable';

const isAndroid = process.env.EXPO_OS === 'android';

/**
 * Bloco de formulário: título pequeno, cartão com as linhas e um rodapé opcional.
 * iOS: estilo de lista agrupada. Android: título em laranja escuro (M3 "list subheader").
 */
export function FormSection({ title, footer, children, footerTone = 'secondary' }: { title?: string; footer?: ReactNode; children: ReactNode; footerTone?: 'secondary' | 'danger' }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: Spacing.xs + 2 }}>
      {title ? (
        <AppText
          accessibilityRole="header"
          size={isAndroid ? 'subheadline' : 'footnote'}
          weight={isAndroid ? 'semibold' : 'regular'}
          tone={isAndroid ? 'brand' : 'secondary'}
          style={{ paddingHorizontal: Spacing.md, textTransform: isAndroid ? 'none' : 'uppercase' }}>
          {title}
        </AppText>
      ) : null}
      <View style={{ backgroundColor: colors.surface, borderRadius: Radius.card, borderCurve: 'continuous', overflow: 'hidden' }}>{children}</View>
      {typeof footer === 'string' ? (
        <AppText size="footnote" tone={footerTone} style={{ paddingHorizontal: Spacing.md }}>
          {footer}
        </AppText>
      ) : (
        footer
      )}
    </View>
  );
}

/** Linha neutra de formulário (ícone + conteúdo), com separador opcional. */
export function FormRow({ icon: IconComponent, children, separator, tone }: { icon?: Icon; children: ReactNode; separator?: boolean; tone?: 'danger' | 'secondary' | 'brand' }) {
  const { colors } = useTheme();
  const iconColor = tone === 'danger' ? colors.dangerText : tone === 'brand' ? colors.brandText : colors.textSecondary;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingLeft: Spacing.md, minHeight: MinTouch + 4 }}>
      {IconComponent ? <IconComponent size={20} weight={tone === 'brand' ? 'fill' : 'regular'} color={iconColor} /> : null}
      <View
        style={{
          flex: 1,
          paddingVertical: Spacing.sm + 2,
          paddingRight: Spacing.md,
          borderBottomWidth: separator ? 0.5 : 0,
          borderBottomColor: colors.separator,
          gap: 2,
        }}>
        {children}
      </View>
    </View>
  );
}

/** "Subtotal ........ R$ 30,00" */
export function SummaryRow({ label, value, bold, separator, valueTone }: { label: string; value: string; bold?: boolean; separator?: boolean; valueTone?: 'success' }) {
  return (
    <FormRow separator={separator}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }} accessible accessibilityLabel={`${label}: ${value}`}>
        <AppText weight={bold ? 'bold' : 'regular'} style={{ flex: 1 }}>
          {label}
        </AppText>
        <AppText weight={bold ? 'bold' : 'regular'} tone={valueTone ?? (bold ? 'primary' : 'secondary')} style={{ fontVariant: ['tabular-nums'] }}>
          {value}
        </AppText>
      </View>
    </FormRow>
  );
}

/** Opção de escolha única: marca de seleção no iPhone, botão de rádio (M3) no Android. */
export function ChoiceRow({ title, detail, icon: IconComponent, selected, onPress, separator }: { title: string; detail?: string; icon?: Icon; selected: boolean; onPress: () => void; separator?: boolean }) {
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingLeft: Spacing.md, minHeight: MinTouch + 4 }}>
      {isAndroid ? <Radio selected={selected} /> : IconComponent ? <IconComponent size={20} color={colors.textSecondary} /> : null}
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.sm,
          paddingVertical: Spacing.sm + 2,
          paddingRight: Spacing.md,
          alignSelf: 'stretch',
          borderBottomWidth: separator ? 0.5 : 0,
          borderBottomColor: colors.separator,
        }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText>{title}</AppText>
          {detail ? (
            <AppText size="footnote" tone="secondary">
              {detail}
            </AppText>
          ) : null}
        </View>
        {!isAndroid && selected ? <CheckIcon size={20} weight="bold" color={colors.brandText} /> : null}
      </View>
    </Touchable>
  );
}

function Radio({ selected }: { selected: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: selected ? colors.brandText : colors.textSecondary, alignItems: 'center', justifyContent: 'center' }}>
      {selected ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brandText }} /> : null}
    </View>
  );
}

/** Linha com interruptor (sucesso em verde, como no SwiftUI). */
export function SwitchRow({ title, value, onValueChange, separator }: { title: string; value: boolean; onValueChange: (v: boolean) => void; separator?: boolean }) {
  const { colors } = useTheme();
  return (
    <FormRow separator={separator}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <AppText style={{ flex: 1 }}>{title}</AppText>
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onValueChange}
          trackColor={{ true: isAndroid ? colors.brand : colors.success, false: colors.field }}
          thumbColor={isAndroid ? (value ? colors.onBrand : colors.textSecondary) : undefined}
        />
      </View>
    </FormRow>
  );
}

type FieldProps = Omit<TextInputProps, 'onChangeText' | 'value'> & {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Formata enquanto a pessoa digita (regra do app: todo campo com formato conhecido tem máscara). */
  mask?: MaskKind;
  error?: string | null;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/** Campo de texto com rótulo em cima, fundo neutro e máscara opcional. */
export function TextField({ label, value, onChangeText, mask, error, style, multiline, ref, ...rest }: FieldProps) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: Spacing.xs }}>
      {label ? (
        <AppText size="footnote" weight="medium" tone="secondary" style={{ paddingHorizontal: Spacing.xs }}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        ref={ref}
        {...rest}
        multiline={multiline}
        accessibilityLabel={rest.accessibilityLabel ?? label ?? rest.placeholder}
        value={value}
        onChangeText={(text) => onChangeText(mask ? applyMask(mask, text) : text)}
        placeholderTextColor={colors.textTertiary}
        selectionColor={colors.brand}
        cursorColor={colors.brand}
        maxFontSizeMultiplier={2}
        style={[
          {
            minHeight: isAndroid ? 56 : 48,
            paddingHorizontal: Spacing.md,
            paddingVertical: multiline ? Spacing.sm + 4 : 0,
            borderRadius: Radius.field,
            borderCurve: 'continuous',
            backgroundColor: colors.field,
            color: colors.text,
            fontFamily: 'Inter-Regular',
            fontSize: isAndroid ? 16 : 17,
            textAlignVertical: multiline ? 'top' : 'center',
            borderWidth: error ? 1.5 : 0,
            borderColor: colors.dangerText,
          },
          style,
        ]}
      />
      {error ? (
        <AppText size="footnote" tone="danger" style={{ paddingHorizontal: Spacing.xs }} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/**
 * Barra fixa embaixo da tela (botão principal). Numa aba (`inTab`), fica acima da barra de abas:
 * no Android o conteúdo da aba já termina acima dela; no iPhone a SafeAreaView das telas nativas
 * soma a altura da barra de abas.
 */
export function BottomBar({ children, inTab }: { children: ReactNode; inTab?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bar = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 0.5,
    borderTopColor: colors.separator,
  };
  if (inTab && !isAndroid) {
    return (
      <ScreensSafeAreaView edges={{ bottom: true }} style={{ backgroundColor: colors.surface, borderTopWidth: 0.5, borderTopColor: colors.separator }}>
        <View style={[bar, { borderTopWidth: 0 }]}>{children}</View>
      </ScreensSafeAreaView>
    );
  }
  return <View style={[bar, { paddingBottom: (inTab ? 0 : Math.max(insets.bottom, Spacing.sm)) + Spacing.md }]}>{children}</View>;
}
