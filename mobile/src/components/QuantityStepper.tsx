import { View } from 'react-native';

import { MAX_QUANTITY } from '../state/cart';
import { MinTouch, useTheme } from '../theme';
import { AppText } from './AppText';
import { MinusIcon, PlusIcon, TrashIcon } from './icons';
import { Touchable } from './Touchable';

/** Seletor de quantidade com botões grandes e ajuste pelo leitor de tela (deslizar para cima/baixo). */
export function QuantityStepper({ value, onChange, min = 1, max = MAX_QUANTITY }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const { colors } = useTheme();
  const removing = min === 0 && value <= 1;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Quantidade"
      accessibilityValue={{ text: String(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment') onChange(Math.min(max, value + 1));
        if (e.nativeEvent.actionName === 'decrement') onChange(Math.max(min, value - 1));
      }}
      style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 999, backgroundColor: colors.field }}>
      <Touchable
        borderlessRipple
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
        style={{ width: MinTouch, height: MinTouch, alignItems: 'center', justifyContent: 'center', opacity: value <= min ? 0.35 : 1 }}>
        {removing ? <TrashIcon size={20} color={colors.text} /> : <MinusIcon size={20} weight="bold" color={colors.text} />}
      </Touchable>
      <AppText weight="semibold" style={{ minWidth: 28, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {value}
      </AppText>
      <Touchable
        borderlessRipple
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
        style={{ width: MinTouch, height: MinTouch, alignItems: 'center', justifyContent: 'center', opacity: value >= max ? 0.35 : 1 }}>
        <PlusIcon size={20} weight="bold" color={colors.text} />
      </Touchable>
    </View>
  );
}
