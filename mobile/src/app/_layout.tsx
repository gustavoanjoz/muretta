import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { SnackbarHost } from '../components/SnackbarHost';
import { resumeOrders, useOrders } from '../state/orders';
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

  // Pedidos em andamento: atualiza o status e reconecta o acompanhamento ao abrir e ao voltar para o app.
  useEffect(() => {
    const run = () => void resumeOrders();
    const unsubscribe = useOrders.persist.hasHydrated() ? (run(), undefined) : useOrders.persist.onFinishHydration(run);
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && run());
    return () => {
      unsubscribe?.();
      subscription.remove();
    };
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
        {/* Pedido: finalizar e reportar problema abrem como folha por cima. */}
        <Stack.Screen name="checkout" options={{ presentation: 'modal', headerLargeTitle: false }} />
        <Stack.Screen name="problema/[id]" options={{ presentation: 'modal', headerLargeTitle: false }} />
        <Stack.Screen name="conta/enderecos" options={{ headerLargeTitle: false }} />
        <Stack.Screen name="conta/endereco" options={{ presentation: 'fullScreenModal', headerLargeTitle: false }} />
      </Stack>
      <SnackbarHost />
    </>
  );
}
