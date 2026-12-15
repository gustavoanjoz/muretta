import { View } from 'react-native';

import { useTheme } from '../theme';
import type { AddressMapProps } from './AddressMap.types';

/** Web (só para a prévia de telas): sem mapa, um fundo neutro no lugar. */
export function AddressMap(_props: AddressMapProps) {
  const { colors } = useTheme();
  return <View style={{ flex: 1, backgroundColor: colors.field }} />;
}
