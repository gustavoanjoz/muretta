import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Ripple sem limite (ícones soltos) em vez de preso à área do botão. */
  borderlessRipple?: boolean;
};

/**
 * Área tocável com o retorno de cada sistema: ripple no Android (M3, camada de estado)
 * e leve transparência no iPhone.
 */
export function Touchable({ style, borderlessRipple, disabled, ...rest }: Props) {
  const { scheme } = useTheme();
  const isAndroid = process.env.EXPO_OS === 'android';
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      android_ripple={
        disabled ? undefined : { color: scheme === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)', borderless: borderlessRipple, foreground: true }
      }
      style={({ pressed }) => [style, !isAndroid && pressed && !disabled ? { opacity: 0.6 } : null]}
    />
  );
}
