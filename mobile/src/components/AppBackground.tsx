import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

/**
 * Fundo com gradiente sutil: um brilho laranja bem leve no topo que some no fundo neutro.
 * Só em poucas telas (Início, entrada, cadastro), para não pesar.
 * No Android fica só a superfície lisa, como pede o Material 3.
 */
export function AppBackground() {
  const { colors, scheme } = useTheme();
  const glow = scheme === 'dark' ? 'rgba(255, 69, 0, 0.22)' : 'rgba(255, 69, 0, 0.14)';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas }]}>
      {process.env.EXPO_OS === 'android' ? null : <LinearGradient colors={[glow, 'rgba(255, 69, 0, 0)']} style={{ height: 360 }} />}
    </View>
  );
}
