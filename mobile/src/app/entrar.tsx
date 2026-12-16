import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { errorMessage } from '../api/errors';
import { AppText } from '../components/AppText';
import { AuthScreen } from '../components/AuthScreen';
import { TextField } from '../components/Form';
import { EnvelopeIcon } from '../components/icons';
import { PrimaryButton } from '../components/PrimaryButton';
import { SocialLoginButtons } from '../components/SocialLoginButtons';
import { Touchable } from '../components/Touchable';
import { parseContact, testAdminIdentifier } from '../lib/contact';
import { lookupAccount, passwordLogin, syncProfile } from '../state/session';
import { snackbar } from '../state/snackbar';
import { Spacing, useTheme } from '../theme';

type Step = 'choose' | 'identifier' | 'password';

/**
 * Entrada no padrão "Continuar com": Apple, Google ou e-mail/celular. Com e-mail ou celular, o servidor
 * diz se a conta existe: existe → senha; não existe → cadastro (código, nome, senha).
 */
export default function WelcomeScreen() {
  const { cadastro } = useLocalSearchParams<{ cadastro?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [step, setStep] = useState<Step>(cadastro === '1' ? 'identifier' : 'choose');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const title = { choose: 'Entre ou crie sua conta', identifier: 'Qual é o seu e-mail ou celular?', password: 'Que bom ver você' }[step];
  const subtitle = {
    choose: 'Escolha como quer continuar. Se ainda não tiver conta, a gente cria na hora.',
    identifier: 'Se você já tem conta, pedimos a senha. Se não, criamos uma.',
    password: `Digite a senha da conta ${identifier}.`,
  }[step];

  const goBack = () => {
    setError(null);
    if (step === 'choose') router.back();
    else if (step === 'identifier') setStep('choose');
    else {
      setPassword('');
      setStep('identifier');
    }
  };

  const serverIdentifier = () => {
    const typed = identifier.trim();
    return testAdminIdentifier(typed) ?? parseContact(typed)?.value ?? null;
  };

  const checkAccount = async () => {
    setError(null);
    const typed = identifier.trim();
    if (testAdminIdentifier(typed)) {
      setStep('password');
      return;
    }
    const contact = parseContact(typed);
    if (!contact) {
      setError('Digite um e-mail ou um celular com DDD.');
      return;
    }
    setWorking(true);
    try {
      if (await lookupAccount(contact.value)) {
        setStep('password');
        setTimeout(() => passwordRef.current?.focus(), 300);
      } else {
        router.replace({ pathname: '/cadastro', params: { contato: typed } });
      }
    } catch (e) {
      setError(errorMessage(e, 'Não deu para conferir agora. Tente de novo.'));
    } finally {
      setWorking(false);
    }
  };

  const login = async () => {
    const id = serverIdentifier();
    if (!id) return;
    setError(null);
    setWorking(true);
    try {
      const user = await passwordLogin(id, password);
      await syncProfile();
      snackbar.show(user?.name ? `Olá, ${user.name.split(' ')[0]}!` : 'Você entrou', { tone: 'success' });
      router.back();
    } catch (e) {
      setError(errorMessage(e, 'Não deu para entrar. Tente de novo.'));
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerLargeTitle: false,
          headerTransparent: true,
          headerLeft: () => (
            <Touchable onPress={goBack} accessibilityRole="button" style={{ paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs }}>
              <AppText tone="brand" weight="medium">
                {step === 'choose' ? 'Fechar' : 'Voltar'}
              </AppText>
            </Touchable>
          ),
        }}
      />
      <AuthScreen title={title} subtitle={subtitle} error={error}>
        {step === 'choose' ? (
          <>
            <SocialLoginButtons />
            <Touchable
              onPress={() => setStep('identifier')}
              accessibilityRole="button"
              style={{ minHeight: 50, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm }}>
              <EnvelopeIcon size={20} color={colors.text} />
              <AppText weight="semibold">Continuar com e-mail ou celular</AppText>
            </Touchable>
            <AppText size="footnote" tone="tertiary" style={{ textAlign: 'center' }}>
              Teste: usuário admin, senha 123456.
            </AppText>
          </>
        ) : step === 'identifier' ? (
          <>
            <TextField
              value={identifier}
              onChangeText={setIdentifier}
              mask="emailOrPhone"
              placeholder="E-mail ou celular com DDD"
              keyboardType="email-address"
              textContentType="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              returnKeyType="next"
              onSubmitEditing={checkAccount}
            />
            <View style={{ flexDirection: 'row' }}>
              <PrimaryButton title="Continuar" onPress={checkAccount} loading={working} disabled={!identifier.trim()} />
            </View>
          </>
        ) : (
          <>
            {/* Campo de usuário escondido, para o gerenciador de senhas saber de qual conta é a senha. */}
            <TextInput value={identifier} textContentType="username" autoComplete="username" editable={false} style={{ height: 0, opacity: 0 }} importantForAccessibility="no" accessibilityElementsHidden />
            <TextField
              ref={passwordRef}
              value={password}
              onChangeText={setPassword}
              placeholder="Senha"
              secureTextEntry
              textContentType="password"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={login}
            />
            <Touchable onPress={() => Alert.alert('Esqueci minha senha', 'A troca de senha por código chega numa próxima versão.')} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingVertical: Spacing.xs }}>
              <AppText size="subheadline" weight="semibold" tone="brand">
                Esqueci minha senha
              </AppText>
            </Touchable>
            <View style={{ flexDirection: 'row' }}>
              <PrimaryButton title="Entrar" onPress={login} loading={working} disabled={!password} />
            </View>
          </>
        )}
      </AuthScreen>
    </>
  );
}
