import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';

import { EmptyState } from '../../../components/EmptyState';
import { ShoppingCartIcon } from '../../../components/icons';

export default function CartScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Carrinho' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ flexGrow: 1 }}>
        <EmptyState
          icon={ShoppingCartIcon}
          title="Seu carrinho está vazio"
          message="Os produtos que você adicionar aparecem aqui, separados por loja."
        />
      </ScrollView>
    </>
  );
}
