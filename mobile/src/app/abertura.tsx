import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../components/AppText';
import { ClockCountdownIcon, type Icon, LightningIcon, QrCodeIcon } from '../components/icons';
import { Touchable } from '../components/Touchable';
import { useBackend } from '../state/backend';
import { Spacing } from '../theme';

const SLIDES: { title: string; subtitle: string; icon: Icon }[] = [
  { title: 'Material de obra na sua porta em minutos', subtitle: 'Do parafuso à tinta, sem sair da obra.', icon: LightningIcon },
  { title: 'Acompanhe a entrega ao vivo', subtitle: 'Você sabe a hora que chega e quem vai entregar.', icon: ClockCountdownIcon },
  { title: 'Pague na entrega', subtitle: 'Pix, cartão ou dinheiro, direto com o entregador.', icon: QrCodeIcon },
];

/**
 * Abertura no primeiro uso, como nos apps de banco: frases grandes sobre fundo escuro com gradiente,
 * barrinhas que passam sozinhas e, embaixo, "Entrar" e "Criar conta".
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const token = useBackend((s) => s.token);

  useEffect(() => {
    let reduce = false;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce = r));
    const timer = setInterval(() => !reduce && setPage((p) => (p + 1) % SLIDES.length), 4000);
    return () => clearInterval(timer);
  }, []);

  // Entrou pela tela de entrada: a abertura sai junto.
  useEffect(() => {
    if (token) router.back();
  }, [token, router]);

  const slide = SLIDES[page];
  const SlideIcon = slide.icon;
  return (
    <Pressable onPress={() => setPage((p) => (p + 1) % SLIDES.length)} accessible={false} style={{ flex: 1, backgroundColor: '#000000' }}>
      <LinearGradient colors={['rgba(199,54,0,0.35)', 'transparent', 'rgba(255,69,0,0.55)']} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <View style={{ flex: 1, padding: Spacing.md, paddingTop: insets.top + Spacing.sm, paddingBottom: insets.bottom + Spacing.md, gap: Spacing.lg }}>
        <View style={{ flexDirection: 'row', gap: Spacing.xs }} accessibilityLabel={`Página ${page + 1} de ${SLIDES.length}`}>
          {SLIDES.map((_, i) => (
            <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= page ? '#FFFFFF' : 'rgba(255,255,255,0.25)' }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppText font="brand" weight="extrabold" size="headline" style={{ color: '#FFFFFF', flex: 1 }}>
            Zé Reboco
          </AppText>
          <Touchable onPress={() => router.back()} accessibilityRole="button" style={{ padding: Spacing.xs }}>
            <AppText size="subheadline" weight="semibold" style={{ color: '#FFFFFF' }}>
              Agora não
            </AppText>
          </Touchable>
        </View>
        <AppText font="brand" weight="extrabold" size="largeTitle" style={{ color: '#FFFFFF' }} accessibilityLiveRegion="polite">
          {slide.title.toUpperCase()}
        </AppText>
        <AppText weight="medium" style={{ color: 'rgba(255,255,255,0.8)' }}>
          {slide.subtitle}
        </AppText>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}>
            <SlideIcon size={110} weight="fill" color="#FF4500" />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <Touchable onPress={() => router.push('/entrar')} accessibilityRole="button" style={{ flex: 1, minHeight: 52, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' }}>
            <AppText weight="semibold" style={{ color: '#FFFFFF' }}>
              Entrar
            </AppText>
          </Touchable>
          <Touchable
            onPress={() => router.push({ pathname: '/entrar', params: { cadastro: '1' } })}
            accessibilityRole="button"
            style={{ flex: 1, minHeight: 52, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' }}>
            <AppText weight="semibold" style={{ color: '#000000' }}>
              Criar conta
            </AppText>
          </Touchable>
        </View>
      </View>
    </Pressable>
  );
}
