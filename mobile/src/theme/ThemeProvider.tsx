import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';

import { dark, light, type Palette } from './colors';

/** Aparência escolhida em Conta > Aparência: segue o celular, sempre claro ou sempre escuro. */
export type AppAppearance = 'system' | 'light' | 'dark';

export const appearanceTitles: Record<AppAppearance, string> = {
  system: 'Automático',
  light: 'Claro',
  dark: 'Escuro',
};

const STORAGE_KEY = 'appearance';

type ThemeValue = {
  colors: Palette;
  scheme: 'light' | 'dark';
  appearance: AppAppearance;
  setAppearance: (value: AppAppearance) => void;
};

const ThemeContext = createContext<ThemeValue | null>(null);

/**
 * Guarda a escolha de aparência e aplica no app todo com `Appearance.setColorScheme`,
 * assim as partes nativas (barra de abas, teclado, alertas) também trocam de tema.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<AppAppearance>('system');
  // Espera a escolha salva antes de desenhar, para o app não abrir claro e virar escuro.
  const [loaded, setLoaded] = useState(false);
  const systemScheme = useColorScheme();
  const scheme = systemScheme === 'dark' ? 'dark' : 'light';
  const colors = scheme === 'dark' ? dark : light;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setAppearanceState(saved);
          Appearance.setColorScheme(saved === 'system' ? 'unspecified' : saved);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // Fundo da janela nativa (aparece atrás das telas durante transições).
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.canvas);
  }, [colors.canvas]);

  const setAppearance = useCallback((value: AppAppearance) => {
    setAppearanceState(value);
    Appearance.setColorScheme(value === 'system' ? 'unspecified' : value);
    AsyncStorage.setItem(STORAGE_KEY, value).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ colors, scheme, appearance, setAppearance }) satisfies ThemeValue,
    [colors, scheme, appearance, setAppearance],
  );
  if (!loaded) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme precisa estar dentro de <ThemeProvider>');
  return value;
}
