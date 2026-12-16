import { ScrollView } from 'react-native';

import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { CheckIcon } from '../../components/icons';
import { ListRow } from '../../components/ListRow';
import { type AppAppearance, appearanceTitles, Spacing, useTheme } from '../../theme';

const options: AppAppearance[] = ['system', 'light', 'dark'];

/** Aparência: Automático (segue o celular), Claro ou Escuro. */
export default function AppearanceScreen() {
  const { appearance, setAppearance, colors } = useTheme();
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: Spacing.md, gap: Spacing.sm }}>
      <Card padded={false}>
        {options.map((option, index) => (
          <ListRow
            key={option}
            title={appearanceTitles[option]}
            onPress={() => setAppearance(option)}
            showsSeparator={index < options.length - 1}
            trailing={appearance === option ? <CheckIcon size={18} weight="bold" color={colors.brandText} /> : null}
          />
        ))}
      </Card>
      <AppText tone="secondary" size="footnote" style={{ paddingHorizontal: Spacing.md }}>
        No Automático, o app fica claro ou escuro junto com o celular.
      </AppText>
    </ScrollView>
  );
}
