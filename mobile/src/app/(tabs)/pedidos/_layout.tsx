import { Stack } from 'expo-router';

import { stackScreenOptions, useTheme } from '../../../theme';

export default function TabStackLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={stackScreenOptions(colors)} />;
}
