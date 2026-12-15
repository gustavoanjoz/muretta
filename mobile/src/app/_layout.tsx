import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { SnackbarHost } from '../components/SnackbarHost';
import { useBackend } from '../state/backend';
import { useOnboarding, whenHydrated } from '../state/onboarding';
import { resumeOrders, useOrders } from '../state/orders';
import { refreshMe } from '../state/session';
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

  // Primeiro uso: abertura com "Entrar" e "Criar conta" (uma vez, dá para pular).
  const router = useRouter();
  useEffect(
    () =>
      whenHydrated([useBackend, useOnboarding], () => {
        const { askedLogin, mark } = useOnboarding.getState();
        if (!askedLogin && !useBackend.getState().token) {
          mark('askedLogin');
          setTimeout(() => router.push('/abertura'), 50);
        } else if (!askedLogin) mark('askedLogin');
        if (useBackend.getState().token) void refreshMe();
      }),
    [router],
  );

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
        <Stack.Screen name="conta/dados" options={{ title: 'Seus dados', headerLargeTitle: false }} />
        <Stack.Screen name="conta/servidor" options={{ title: 'Servidor', headerLargeTitle: false }} />
        <Stack.Screen name="conta/sobre" options={{ title: 'Sobre o app', headerLargeTitle: false }} />
        {/* Entrada: abertura em tela cheia; entrar e cadastro como folha por cima. */}
        <Stack.Screen name="abertura" options={{ presentation: 'fullScreenModal', headerShown: false }} />
        <Stack.Screen name="entrar" options={{ presentation: 'modal' }} />
        <Stack.Screen name="cadastro" options={{ presentation: 'modal' }} />
        {/* Lojista */}
        <Stack.Screen name="loja-painel/index" options={{ title: 'Minha loja' }} />
        <Stack.Screen name="loja-painel/[id]" options={{ headerLargeTitle: false }} />
        <Stack.Screen name="conta/endereco" options={{ presentation: 'fullScreenModal', headerLargeTitle: false }} />
      </Stack>
      <SnackbarHost />
    </>
  );
}
