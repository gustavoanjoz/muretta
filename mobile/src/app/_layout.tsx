import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { fontAssets, stackScreenOptions, ThemeProvider, useTheme } from '../theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  // Sem as fontes a tela piscaria com a fonte do sistema; a abertura fica até elas carregarem.
  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider>
      <RootStack />
    </ThemeProvider>
  );
}

function RootStack() {
  const { colors, scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={stackScreenOptions(colors)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Conta fica fora da barra de abas: abre pelo botão de usuário no topo da Início. */}
        <Stack.Screen name="conta/index" options={{ title: 'Conta' }} />
        <Stack.Screen name="conta/aparencia" options={{ title: 'Aparência', headerLargeTitle: false }} />
      </Stack>
    </>
  );
}
