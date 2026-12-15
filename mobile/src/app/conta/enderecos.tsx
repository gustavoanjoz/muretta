import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { AddressSummary } from '../../components/AddressSummary';
import { AppText } from '../../components/AppText';
import { EmptyState } from '../../components/EmptyState';
import { FormRow, FormSection } from '../../components/Form';
import { MapPinIcon, PencilSimpleIcon, PlusIcon } from '../../components/icons';
import { Touchable } from '../../components/Touchable';
import { useAccount } from '../../state/account';
import { MinTouch, Spacing, useTheme } from '../../theme';

/** Endereços: tocar escolhe onde entregar; o lápis edita; "Adicionar endereço" abre o mapa. */
export default function AddressesScreen() {
  const { gerenciar } = useLocalSearchParams<{ gerenciar?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const addresses = useAccount((s) => s.addresses);
  const selectedId = useAccount((s) => s.selectedAddressId ?? s.addresses[0]?.id);
  const managing = gerenciar === '1';

  return (
    <>
      <Stack.Screen options={{ title: managing ? 'Endereços' : 'Entregar em', headerLargeTitle: false }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg, flexGrow: addresses.length ? undefined : 1 }}>
        {!addresses.length ? <EmptyState icon={MapPinIcon} title="Nenhum endereço" message="Adicione onde você quer receber os pedidos." /> : null}
        <FormSection footer={addresses.length ? 'Toque para escolher onde entregar. Use o lápis para editar.' : undefined}>
          {addresses.map((address) => (
            <View key={address.id} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.5, borderBottomColor: colors.separator }}>
              <Touchable
                style={{ flex: 1 }}
                onPress={() => {
                  useAccount.getState().selectAddress(address.id);
                  if (!managing) router.back();
                }}
                accessibilityRole="button"
                accessibilityHint="Escolhe este endereço para a entrega">
                <AddressSummary address={address} selected={address.id === selectedId} />
              </Touchable>
              <Touchable
                borderlessRipple
                onPress={() => router.push({ pathname: '/conta/endereco', params: { id: address.id } })}
                accessibilityRole="button"
                accessibilityLabel={`Editar ${address.label}`}
                style={{ width: MinTouch, height: MinTouch, alignItems: 'center', justifyContent: 'center', marginRight: Spacing.xs }}>
                <PencilSimpleIcon size={20} color={colors.textSecondary} />
              </Touchable>
            </View>
          ))}
          <Touchable onPress={() => router.push('/conta/endereco')} accessibilityRole="button">
            <FormRow icon={PlusIcon} tone="brand">
              <AppText tone="brand" weight="semibold">
                Adicionar endereço
              </AppText>
            </FormRow>
          </Touchable>
        </FormSection>
      </ScrollView>
    </>
  );
}
