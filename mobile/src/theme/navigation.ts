import type { NativeStackNavigationOptions } from 'expo-router/native-stack';

import type { Palette } from './colors';
import { brandFamily, interFamily } from './fonts';

/** Barra de navegação nativa com as fontes do app (título grande no iOS). */
export function stackScreenOptions(colors: Palette): NativeStackNavigationOptions {
  return {
    headerLargeTitle: process.env.EXPO_OS === 'ios',
    headerLargeTitleShadowVisible: false,
    headerShadowVisible: false,
    headerTransparent: process.env.EXPO_OS === 'ios',
    headerBlurEffect: 'systemChromeMaterial',
    headerStyle: process.env.EXPO_OS === 'ios' ? undefined : { backgroundColor: colors.canvas },
    headerTintColor: colors.text,
    // Android: título no tamanho titleLarge do M3 (22), alinhado à esquerda (padrão do Android).
    headerTitleStyle: { fontFamily: brandFamily.bold, color: colors.text, ...(process.env.EXPO_OS === 'android' ? { fontSize: 22 } : null) },
    headerLargeTitleStyle: { fontFamily: brandFamily.extrabold, color: colors.text },
    headerBackButtonDisplayMode: 'minimal',
    headerBackTitleStyle: { fontFamily: interFamily.regular },
    contentStyle: { backgroundColor: colors.canvas },
  };
}
