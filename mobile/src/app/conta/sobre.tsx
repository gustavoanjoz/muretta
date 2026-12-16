import Constants from 'expo-constants';
import { ScrollView } from 'react-native';

import { FormSection, SummaryRow } from '../../components/Form';
import { useCatalog } from '../../state/catalog';
import { Spacing, useTheme } from '../../theme';

/** Versão e loja do catálogo em uso. */
export default function AboutScreen() {
  const { colors } = useTheme();
  const storeName = useCatalog((s) => s.store?.name);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: Spacing.md }}>
      <FormSection footer="Versão em React Native, separada do app SwiftUI.">
        <SummaryRow label="Versão" value={`${Constants.expoConfig?.version ?? '?'} (React Native)`} separator />
        <SummaryRow label="Catálogo" value={storeName ?? 'Carregando'} />
      </FormSection>
    </ScrollView>
  );
}
