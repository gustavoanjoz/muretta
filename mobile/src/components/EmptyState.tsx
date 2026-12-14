import { View } from 'react-native';

import { Spacing } from '../theme';
import { AppText } from './AppText';
import type { Icon } from './icons';
import { IconBadge } from './IconBadge';

/** Tela vazia: ícone, título e um texto curto explicando o próximo passo. */
export function EmptyState({ icon, title, message }: { icon: Icon; title: string; message: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.sm }}>
      <IconBadge icon={icon} size={64} />
      <AppText font="brand" size="title3" style={{ marginTop: Spacing.sm, textAlign: 'center' }}>
        {title}
      </AppText>
      <AppText tone="secondary" style={{ textAlign: 'center' }}>
        {message}
      </AppText>
    </View>
  );
}
