import { Image } from 'expo-image';
import { Alert } from 'react-native';

import { useTheme } from '../theme';
import { AppText } from './AppText';
import { AppleLogoIcon } from './icons';
import { Touchable } from './Touchable';

/**
 * "Continuar com Apple" (só no iPhone) e "Continuar com Google".
 * Por enquanto os dois guardam o lugar: Apple exige a conta paga de desenvolvedor; o Google precisa de
 * um cliente OAuth para Android (SHA-1 da chave) e para o bundle com.zereboco.app.rn no Google Cloud.
 */
export function SocialLoginButtons() {
  const { scheme } = useTheme();
  const soon = (provider: string) =>
    Alert.alert('Em breve', `O login com ${provider} chega numa próxima versão. Por enquanto, entre com e-mail ou celular e senha.`);
  const pill = { minHeight: 50, borderRadius: 999, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8, overflow: 'hidden' as const };
  return (
    <>
      {process.env.EXPO_OS === 'ios' ? (
        <Touchable onPress={() => soon('Apple')} accessibilityRole="button" style={[pill, { backgroundColor: scheme === 'dark' ? '#FFFFFF' : '#000000' }]}>
          <AppleLogoIcon size={20} weight="fill" color={scheme === 'dark' ? '#000000' : '#FFFFFF'} />
          <AppText weight="semibold" style={{ color: scheme === 'dark' ? '#000000' : '#FFFFFF' }}>
            Continuar com Apple
          </AppText>
        </Touchable>
      ) : null}
      {/* Padrão do Google: fundo branco, borda cinza, texto #1F1F1F e o "G" de 4 cores. */}
      <Touchable onPress={() => soon('Google')} accessibilityRole="button" style={[pill, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#747775' }]}>
        <Image source={require('../../assets/auth/google-g.png')} style={{ width: 20, height: 20 }} accessible={false} />
        <AppText weight="semibold" style={{ color: '#1F1F1F' }}>
          Continuar com Google
        </AppText>
      </Touchable>
    </>
  );
}
