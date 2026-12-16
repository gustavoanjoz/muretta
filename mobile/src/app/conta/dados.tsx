import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';

import { FormSection, TextField } from '../../components/Form';
import { useAccount } from '../../state/account';
import { useBackend } from '../../state/backend';
import { syncProfile } from '../../state/session';
import { Spacing, useTheme } from '../../theme';

/** Nome, celular e e-mail. Ao sair da tela, nome e celular vão para a conta no servidor. */
export default function PersonalDataScreen() {
  const { colors } = useTheme();
  const profile = useAccount((s) => s.profile);
  const setProfile = useAccount((s) => s.setProfile);
  const token = useBackend((s) => s.token);
  // Ao sair da tela, nome e celular vão para a conta no servidor.
  useEffect(() => () => void syncProfile(), []);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: Spacing.md }}>
      <FormSection footer={token ? 'Também ficam salvos na sua conta no servidor.' : 'Ficam guardados neste aparelho.'}>
        <View style={{ padding: Spacing.sm, gap: Spacing.sm }}>
          <TextField label="Nome" value={profile.name} onChangeText={(name) => setProfile({ ...profile, name })} textContentType="name" autoComplete="name" autoCapitalize="words" />
          <TextField label="Celular" value={profile.phone} onChangeText={(phone) => setProfile({ ...profile, phone })} mask="phone" keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" />
          <TextField
            label="E-mail"
            value={profile.email}
            onChangeText={(email) => setProfile({ ...profile, email })}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!token}
          />
        </View>
      </FormSection>
    </ScrollView>
  );
}
