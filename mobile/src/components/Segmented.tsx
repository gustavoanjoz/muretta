import { View } from 'react-native';

import { Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import { CheckIcon } from './icons';
import { Touchable } from './Touchable';

type Option<T extends string> = { id: T; title: string };

/**
 * Escolha entre poucas opções lado a lado. iPhone: controle segmentado do sistema.
 * Android: "segmented buttons" do M3 (contorno, selecionado preenchido com marca de seleção).
 */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  const { colors, scheme } = useTheme();
  const isAndroid = process.env.EXPO_OS === 'android';
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        borderRadius: isAndroid ? 999 : 9,
        padding: isAndroid ? 0 : 2,
        backgroundColor: isAndroid ? 'transparent' : colors.field,
        borderWidth: isAndroid ? 1 : 0,
        borderColor: colors.separator,
        overflow: 'hidden',
      }}>
      {options.map((option, index) => {
        const selected = option.id === value;
        return (
          <Touchable
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={option.title}
            style={{
              flex: 1,
              flexDirection: 'row',
              gap: 4,
              minHeight: isAndroid ? 40 : 32,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: Spacing.xs,
              borderRadius: isAndroid ? 0 : 7,
              borderLeftWidth: isAndroid && index > 0 ? 1 : 0,
              borderLeftColor: colors.separator,
              backgroundColor: selected ? (isAndroid ? colors.navIndicator : scheme === 'dark' ? '#636366' : '#FFFFFF') : 'transparent',
            }}>
            {isAndroid && selected ? <CheckIcon size={16} weight="bold" color={colors.text} /> : null}
            <AppText size={isAndroid ? 'subheadline' : 'footnote'} weight={selected ? 'semibold' : 'medium'} numberOfLines={1}>
              {option.title}
            </AppText>
          </Touchable>
        );
      })}
    </View>
  );
}
