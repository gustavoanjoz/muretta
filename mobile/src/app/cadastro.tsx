import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '../api/errors';
import { AppText } from '../components/AppText';
import { AuthScreen } from '../components/AuthScreen';
import { TextField } from '../components/Form';
import { OTPField } from '../components/OTPField';
import { PrimaryButton } from '../components/PrimaryButton';
import { Touchable } from '../components/Touchable';
import { type Contact, formatPhone, parseContact } from '../lib/contact';
import { useAccount } from '../state/account';
import { setPassword as savePassword, startEmailCode, syncProfile, verifyEmailCode } from '../state/session';
import { snackbar } from '../state/snackbar';
import { Spacing } from '../theme';

type Step = 'contact' | 'email' | 'code' | 'name' | 'finish';

/**
 * Cadastro no conceito do iFood: uma pergunta por tela.
 * 1. E-mail ou celular → (celular: e-mail) → 2. código no e-mail → 3. nome → 4. o outro contato e a senha.
 * O código vai sempre para o e-mail (SMS custa dinheiro). O endereço vem depois, no mapa.
 */
export default function SignUpScreen() {
  const { contato } = useLocalSearchParams<{ contato?: string }>();
  const router = useRouter();
  const [step, setStep] = useState<Step>('contact');
  const [contactText, setContactText] = useState(contato ?? '');
  const [contact, setContact] = useState<Contact | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [codeLength, setCodeLength] = useState(6);
  const [code, setCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [other, setOther] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const verificationEmail = contact?.kind === 'email' ? contact.value : parseContact(other)?.kind === 'email' ? parseContact(other)!.value : null;

  // Vindo do "Continuar com" com um contato válido: pula a primeira pergunta.
  useEffect(() => {
    if (contato && parseContact(contato)) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const titles: Record<Step, string> = {
    contact: 'Qual é o seu e-mail ou celular?',
    email: 'E o seu e-mail?',
    code: 'Digite o código',
    name: 'Como você se chama?',
    finish: 'Falta pouco',
  };
  const subtitles: Record<Step, string> = {
    contact: 'É com ele que você vai entrar no app.',
    email: 'Mandamos o código de confirmação para o e-mail. Ele também recebe recibos e avisos.',
    code: `Enviamos um código de ${codeLength} números para ${verificationEmail ?? ''}.`,
    name: 'Seu nome aparece para a loja e para o entregador.',
    finish:
      contact?.kind === 'email'
        ? 'Informe seu celular com DDD (para o entregador falar com você) e crie uma senha.'
        : 'Informe seu e-mail (para recibos e avisos) e crie uma senha.',
  };

  const otherContact = parseContact(other);
  const canContinue = {
    contact: !!parseContact(contactText),
    email: otherContact?.kind === 'email',
    code: code.length === codeLength,
    name: !!firstName.trim() && !!lastName.trim(),
    finish: password.length >= 6 && !!otherContact && otherContact.kind !== contact?.kind,
  }[step];

  const sendCode = async (email: string) => {
    setWorking(true);
    setCode('');
    try {
      const dev = await startEmailCode(email);
      setDevCode(dev);
      setCodeLength(dev?.length || 6);
      setStep('code');
    } catch (e) {
      setError(errorMessage(e, 'Não deu para enviar o código. Tente de novo.'));
    } finally {
      setWorking(false);
    }
  };

  const verify = async (typed = code) => {
    if (!verificationEmail || working) return;
    setWorking(true);
    setError(null);
    try {
      await verifyEmailCode(verificationEmail, typed);
      setStep('name');
    } catch (e) {
      setError(errorMessage(e, 'Código incorreto.'));
      setCode('');
    } finally {
      setWorking(false);
    }
  };

  const createAccount = async () => {
    if (!contact || !otherContact) return;
    const email = contact.kind === 'email' ? contact.value : otherContact.value;
    const phone = contact.kind === 'phone' ? contact.value : otherContact.value;
    const name = `${firstName.trim()} ${lastName.trim()}`;
    setWorking(true);
    setError(null);
    try {
      await savePassword(password, name, phone);
      useAccount.getState().setProfile({ name, email, phone: formatPhone(phone) });
      await syncProfile();
      snackbar.show(`Conta criada. Bem-vindo, ${firstName.trim()}!`, { tone: 'success' });
      router.back();
    } catch (e) {
      setError(errorMessage(e, 'Não deu para criar a conta. Tente de novo.'));
    } finally {
      setWorking(false);
    }
  };

  function next() {
    setError(null);
    switch (step) {
      case 'contact': {
        const parsed = parseContact(contactText);
        if (!parsed) return;
        setContact(parsed);
        if (parsed.kind === 'phone') {
          setOther('');
          setStep('email');
        } else void sendCode(parsed.value);
        return;
      }
      case 'email':
        if (otherContact?.kind === 'email') void sendCode(otherContact.value);
        return;
      case 'code':
        void verify();
        return;
      case 'name':
        // Quem começou pelo celular já deu o e-mail; agora pede só a senha (o "outro" já é o e-mail).
        if (contact?.kind === 'email') setOther('');
        setStep('finish');
        return;
      case 'finish':
        void createAccount();
    }
  }

  const back = () => {
    setError(null);
    const previous: Record<Step, Step | null> = { contact: null, email: 'contact', code: contact?.kind === 'phone' ? 'email' : 'contact', name: 'code', finish: 'name' };
    const target = previous[step];
    if (target) setStep(target);
    else router.back();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Criar conta',
          headerLargeTitle: false,
          headerLeft: () => (
            <Touchable onPress={back} accessibilityRole="button" style={{ paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs }}>
              <AppText tone="brand" weight="medium">
                {step === 'contact' ? 'Fechar' : 'Voltar'}
              </AppText>
            </Touchable>
          ),
        }}
      />
      <AuthScreen title={titles[step]} subtitle={subtitles[step]} error={error}>
        {step === 'contact' ? (
          <TextField value={contactText} onChangeText={setContactText} mask="emailOrPhone" placeholder="E-mail ou celular com DDD" keyboardType="email-address" textContentType="username" autoComplete="username" autoCapitalize="none" autoCorrect={false} autoFocus onSubmitEditing={next} />
        ) : step === 'email' ? (
          <TextField value={other} onChangeText={setOther} placeholder="E-mail" keyboardType="email-address" textContentType="emailAddress" autoComplete="email" autoCapitalize="none" autoCorrect={false} autoFocus onSubmitEditing={next} />
        ) : step === 'code' ? (
          <>
            <OTPField value={code} onChange={setCode} length={codeLength} onComplete={(c) => void verify(c)} />
            {devCode ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppText size="footnote" tone="secondary" style={{ flex: 1 }}>
                  Servidor de teste: código {devCode}.
                </AppText>
                <Touchable
                  onPress={() => {
                    setCode(devCode);
                    void verify(devCode);
                  }}
                  accessibilityRole="button"
                  style={{ padding: Spacing.xs }}>
                  <AppText size="footnote" weight="semibold" tone="brand">
                    Usar código
                  </AppText>
                </Touchable>
              </View>
            ) : null}
            <Touchable onPress={() => verificationEmail && sendCode(verificationEmail)} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingVertical: Spacing.xs }}>
              <AppText size="subheadline" weight="semibold" tone="brand">
                Reenviar código
              </AppText>
            </Touchable>
          </>
        ) : step === 'name' ? (
          <>
            <TextField value={firstName} onChangeText={setFirstName} placeholder="Nome" textContentType="givenName" autoComplete="given-name" autoCapitalize="words" autoFocus />
            <TextField value={lastName} onChangeText={setLastName} placeholder="Sobrenome" textContentType="familyName" autoComplete="family-name" autoCapitalize="words" onSubmitEditing={next} />
          </>
        ) : (
          <>
            {contact?.kind === 'email' ? (
              <TextField value={other} onChangeText={setOther} mask="phone" placeholder="Celular com DDD" keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" autoFocus />
            ) : (
              <TextField value={other} onChangeText={setOther} placeholder="E-mail" keyboardType="email-address" textContentType="emailAddress" autoComplete="email" autoCapitalize="none" autoCorrect={false} />
            )}
            <TextField value={password} onChangeText={setPassword} placeholder="Senha (mínimo 6 caracteres)" secureTextEntry textContentType="newPassword" autoComplete="new-password" onSubmitEditing={next} />
          </>
        )}
        <View style={{ flexDirection: 'row' }}>
          <PrimaryButton title={step === 'finish' ? 'Criar conta' : 'Continuar'} onPress={next} loading={working} disabled={!canContinue} />
        </View>
        {step === 'finish' ? (
          <AppText size="footnote" tone="secondary">
            Ao criar a conta, você concorda com os termos de uso e a política de privacidade do Zé Reboco.
          </AppText>
        ) : null}
      </AuthScreen>
    </>
  );
}
