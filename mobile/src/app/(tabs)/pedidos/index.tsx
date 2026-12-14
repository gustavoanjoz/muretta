import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';

import { EmptyState } from '../../../components/EmptyState';
import { ReceiptIcon } from '../../../components/icons';

export default function OrdersScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Pedidos' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ flexGrow: 1 }}>
        <EmptyState icon={ReceiptIcon} title="Nenhum pedido ainda" message="Quando você fizer um pedido, dá para acompanhar a entrega por aqui." />
      </ScrollView>
    </>
  );
}
