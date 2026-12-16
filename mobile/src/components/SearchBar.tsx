import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { interFamily, MinTouch, Spacing, TextSizes, useTheme } from '../theme';
import { MagnifyingGlassIcon, XIcon } from './icons';
import { Touchable } from './Touchable';

/**
 * Barra de busca do Material 3 (Android): pílula de 56 dp em surfaceContainerHigh,
 * lupa à esquerda e botão de limpar à direita. No iPhone a busca usa o campo nativo da barra.
 */
export function SearchBar({
  value,
  onChangeText,
  placeholder,
  onFocusChange,
  trailing,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  onFocusChange?: (focused: boolean) => void;
  /** Ação à direita quando o campo está vazio (ex.: busca por foto). */
  trailing?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: 56,
        borderRadius: 28,
        paddingLeft: Spacing.md,
        paddingRight: Spacing.xs,
        gap: Spacing.md,
        backgroundColor: colors.field,
        borderWidth: focused ? 2 : 0,
        borderColor: colors.brandText,
      }}>
      <MagnifyingGlassIcon size={24} color={colors.text} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        cursorColor={colors.brandText}
        selectionColor={colors.navIndicator}
        returnKeyType="search"
        autoCorrect={false}
        onFocus={() => {
          setFocused(true);
          onFocusChange?.(true);
        }}
        onBlur={() => {
          setFocused(false);
          onFocusChange?.(false);
        }}
        autoCapitalize="none"
        accessibilityLabel={placeholder}
        style={{ flex: 1, height: '100%', padding: 0, color: colors.text, fontFamily: interFamily.regular, fontSize: TextSizes.body.fontSize }}
      />
      {value ? (
        <Touchable
          borderlessRipple
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Limpar busca"
          style={{ width: MinTouch, height: MinTouch, alignItems: 'center', justifyContent: 'center' }}>
          <XIcon size={24} color={colors.textSecondary} />
        </Touchable>
      ) : (
        trailing ?? null
      )}
    </View>
  );
}
