import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { SERVERS } from '../../api/client';
import { errorMessage } from '../../api/errors';
import { ChoiceRow, FormRow, FormSection, TextField } from '../../components/Form';
import { AppText } from '../../components/AppText';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ApiClient } from '../../api/client';
import { apiClient, useBackend } from '../../state/backend';
import { useCatalog } from '../../state/catalog';
import { logout } from '../../state/session';
import { snackbar } from '../../state/snackbar';
import { Spacing, useTheme } from '../../theme';

const CUSTOM = 'custom';

/** Servidor: escolhe uma opção pronta (sem digitar) e toca em Conectar. "Outro endereço" é para testes. */
export default function ServerScreen() {
  const { colors } = useTheme();
  const baseURL = useBackend((s) => s.baseURL);
  const user = useBackend((s) => s.user);
  const token = useBackend((s) => s.token);
  const storeName = useCatalog((s) => s.store?.name);
  const preset = SERVERS.find((s) => s.url === baseURL);
  const [choice, setChoice] = useState<string>(preset?.url ?? CUSTOM);
  const [custom, setCustom] = useState(preset ? '' : baseURL);
  const [connecting, setConnecting] = useState(false);
  const target = choice === CUSTOM ? custom.trim() : choice;

  const connect = async () => {
    if (!/^https?:\/\/\S+$/.test(target)) {
      snackbar.show('Endereço inválido. Use https://…', { tone: 'error' });
      return;
    }
    setConnecting(true);
    try {
      const r = await new ApiClient(target).send<{ categories: unknown[] }>('GET', 'v1/categories');
      // A sessão é de um servidor só: trocar de servidor sai da conta.
      if (target !== baseURL && token) await logout();
      useBackend.getState().setBaseURL(target);
      void useCatalog.getState().load();
      snackbar.show(`Conectado: ${r.categories.length} categorias`, { tone: 'success' });
    } catch (e) {
      snackbar.show(errorMessage(e, 'Não foi possível conectar'), { tone: 'error' });
    } finally {
      setConnecting(false);
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}>
      <FormSection title="Escolha o servidor" footer={`Conectado agora: ${apiClient().baseURL}${storeName ? `. Loja: ${storeName}.` : '.'}`}>
        {SERVERS.map((s) => (
          <ChoiceRow key={s.id} title={s.title} detail={s.url.replace(/^https?:\/\//, '')} selected={choice === s.url} onPress={() => setChoice(s.url)} separator />
        ))}
        <ChoiceRow title="Outro endereço" detail="Para testes" selected={choice === CUSTOM} onPress={() => setChoice(CUSTOM)} separator={choice === CUSTOM} />
        {choice === CUSTOM ? (
          <View style={{ padding: Spacing.sm }}>
            <TextField value={custom} onChangeText={setCustom} placeholder="https://…" keyboardType="url" autoCapitalize="none" autoCorrect={false} />
          </View>
        ) : null}
      </FormSection>
      <View style={{ flexDirection: 'row' }}>
        <PrimaryButton title="Conectar" onPress={connect} loading={connecting} disabled={!target} />
      </View>
      <FormSection title="Sessão">
        <FormRow>
          <View style={{ flexDirection: 'row' }}>
            <AppText style={{ flex: 1 }}>Sessão na API</AppText>
            <AppText tone="secondary">{token ? (user?.email ?? 'Ativa') : 'Sem sessão'}</AppText>
          </View>
        </FormRow>
      </FormSection>
    </ScrollView>
  );
}
