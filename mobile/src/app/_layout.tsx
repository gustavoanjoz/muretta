import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SnackbarHost } from '../components/SnackbarHost';
import { fontAssets, stackScreenOptions, ThemeProvider, useTheme } from '../theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);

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

  // Só some com a abertura quando fontes e tema já estão prontos (este componente só monta depois).
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={stackScreenOptions(colors)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Conta fica fora da barra de abas: abre pelo botão de usuário no topo da Início. */}
        <Stack.Screen name="conta/index" options={{ title: 'Conta' }} />
        <Stack.Screen name="conta/aparencia" options={{ title: 'Aparência', headerLargeTitle: false }} />
        {/* Catálogo: abre por cima das abas, a partir da Início, da Busca ou do carrinho. */}
        <Stack.Screen name="categorias" options={{ title: 'Categorias' }} />
        <Stack.Screen name="categoria/[id]" />
        <Stack.Screen name="produto/[id]" options={{ headerLargeTitle: false }} />
        <Stack.Screen name="loja/[id]" options={{ headerLargeTitle: false }} />
        <Stack.Screen name="busca-foto" options={{ presentation: 'modal', headerLargeTitle: false }} />
      </Stack>
      <SnackbarHost />
    </>
  );
}
