import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';

import { CategoryBrowseGrid } from '../components/CategoryBrowseGrid';
import { useCatalog } from '../state/catalog';
import { Spacing } from '../theme';

/** "Todas" as categorias, aberta pela última casa da grade da Início. */
export default function AllCategoriesScreen() {
  const categories = useCatalog((s) => s.categories);
  return (
    <>
      <Stack.Screen options={{ title: 'Categorias' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: Spacing.md }}>
        <CategoryBrowseGrid categories={categories} />
      </ScrollView>
    </>
  );
}
