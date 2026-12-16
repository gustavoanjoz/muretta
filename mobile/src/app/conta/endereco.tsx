import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../components/AppText';
import { AddressMap } from '../../components/AddressMap';
import { FALLBACK_CENTER, type LatLng } from '../../components/AddressMap.types';
import { PLACE_ICONS } from '../../components/AddressSummary';
import { TextField } from '../../components/Form';
import { IconBadge } from '../../components/IconBadge';
import { MapPinIcon, WarningCircleIcon } from '../../components/icons';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Segmented } from '../../components/Segmented';
import { Touchable } from '../../components/Touchable';
import { addressAt, coordinateFor, currentAddress, lookupCEP } from '../../lib/location';
import { type Address, addressIsValid, newAddress, PLACE_TYPES, type PlaceType, useAccount } from '../../state/account';
import { Spacing, useTheme } from '../../theme';

/**
 * Novo endereço / editar endereço em mapa de tela cheia, com um painel embaixo (igual ao SwiftUI):
 * 1. Começa pelo CEP ou por "Usar minha localização".
 * 2. O pino fica fixo no centro; a pessoa arrasta o mapa e a rua é atualizada pelo ponto.
 * 3. Número, complemento, referência, tipo de local e quem recebe.
 */
export default function AddressFormScreen() {
  const { id, primeiro } = useLocalSearchParams<{ id?: string; primeiro?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const existing = useAccount((s) => (id ? s.addresses.find((a) => a.id === id) : undefined));
  const isNew = !existing;
  const isFirstUse = primeiro === '1';

  const [address, setAddress] = useState<Address>(() => existing ?? newAddress());
  const [step, setStep] = useState<'start' | 'details'>(existing ? 'details' : 'start');
  const [center, setCenter] = useState<LatLng>(existing?.lat !== undefined && existing.lng !== undefined ? { latitude: existing.lat, longitude: existing.lng } : FALLBACK_CENTER);
  const [centerKey, setCenterKey] = useState(existing?.lat !== undefined ? 1 : 0);
  const [cepError, setCepError] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [locating, setLocating] = useState(false);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [someoneElse, setSomeoneElse] = useState(!!existing?.recipientName);
  const [nickname, setNickname] = useState(existing?.placeType === 'outro' ? existing.label : '');
  const numberRef = useRef<ComponentRef<typeof TextInput>>(null);
  const pinTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepRef = useRef(step);
  stepRef.current = step;

  const update = (changes: Partial<Address>) => setAddress((a) => ({ ...a, ...changes }));

  const moveTo = (point: LatLng) => {
    setCenter(point);
    setCenterKey((k) => k + 1);
    update({ lat: point.latitude, lng: point.longitude });
  };

  const goToDetails = (focusNumber: boolean) => {
    setStep('details');
    if (focusNumber) setTimeout(() => numberRef.current?.focus(), 350);
  };

  const useCurrentLocation = async (automatic = false) => {
    setLocationError(null);
    setLocating(true);
    try {
      const found = await currentAddress(address);
      // Na tentativa automática, não atropela o que a pessoa já começou.
      if (automatic && stepRef.current !== 'start') return;
      setAddress(found);
      setCepError(null);
      if (found.lat !== undefined && found.lng !== undefined) moveTo({ latitude: found.lat, longitude: found.lng });
      goToDetails(!automatic);
    } catch (e) {
      if (!automatic) setLocationError(e instanceof Error ? e.message : 'Não conseguimos achar sua localização.');
    } finally {
      setLocating(false);
    }
  };

  // Endereço novo: tenta a localização ao abrir; antigo sem ponto: acha pelo texto.
  useEffect(() => {
    if (isNew) void useCurrentLocation(true);
    else if (existing?.lat === undefined) {
      coordinateFor(address).then((point) => point && moveTo(point));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCEPChange = async (cep: string) => {
    update({ cep });
    if (cep.replace(/\D/g, '').length !== 8) return;
    setCepError(null);
    setLookingUp(true);
    try {
      const result = await lookupCEP(cep);
      const next = { ...address, cep, ...result, lat: undefined, lng: undefined, remoteId: undefined };
      setAddress(next);
      const point = await coordinateFor(next);
      if (point) moveTo(point);
      goToDetails(true);
    } catch (e) {
      setCepError(e instanceof Error ? e.message : 'Não deu para buscar o CEP.');
    } finally {
      setLookingUp(false);
    }
  };

  /** O mapa parou: atualiza rua e bairro pelo ponto do pino. */
  const onPinMoved = (point: LatLng) => {
    if (pinTimer.current) clearTimeout(pinTimer.current);
    pinTimer.current = setTimeout(async () => {
      setResolvingPin(true);
      try {
        const updated = await addressAt(point, address);
        setAddress((a) => ({ ...updated, number: a.number, complement: a.complement, reference: a.reference, recipientName: a.recipientName, recipientPhone: a.recipientPhone, placeType: a.placeType, label: a.label }));
      } catch {
        update({ lat: point.latitude, lng: point.longitude, remoteId: undefined });
      } finally {
        setResolvingPin(false);
      }
    }, 400);
  };

  const canSave = addressIsValid(address) && !resolvingPin && (!someoneElse || !!address.recipientName.trim());

  const save = () => {
    const trimmedNick = nickname.trim();
    const saved: Address = {
      ...address,
      label: address.placeType === 'outro' && trimmedNick ? trimmedNick : (PLACE_TYPES.find((p) => p.id === address.placeType)?.title ?? 'Casa'),
      recipientName: someoneElse ? address.recipientName.trim() : '',
      recipientPhone: someoneElse ? address.recipientPhone : '',
      // Endereço editado é recriado no servidor no próximo pedido.
      remoteId: isNew ? address.remoteId : undefined,
    };
    useAccount.getState().saveAddress(saved);
    router.back();
  };

  const confirmDelete = () =>
    Alert.alert('Excluir este endereço?', 'Ele sai da sua lista de endereços.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          useAccount.getState().deleteAddress(address.id);
          router.back();
        },
      },
    ]);

  const PinIcon = PLACE_ICONS[address.placeType] ?? MapPinIcon;
  const place = [address.neighborhood, address.city, address.state].filter(Boolean).join(', ');

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen
        options={{
          title: isFirstUse ? 'Onde vamos entregar?' : isNew ? 'Novo endereço' : 'Editar endereço',
          headerLargeTitle: false,
          headerTransparent: false,
          headerLeft:
            process.env.EXPO_OS === 'ios'
              ? () => (
                  <Touchable onPress={() => router.back()} accessibilityRole="button" style={{ paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs }}>
                    <AppText tone="brand">{isFirstUse ? 'Agora não' : 'Cancelar'}</AppText>
                  </Touchable>
                )
              : undefined,
        }}
      />
      <View style={{ flex: 1 }}>
        <AddressMap center={center} centerKey={centerKey} interactive={step === 'details'} onMoveEnd={onPinMoved} />
        {step === 'start' ? <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: colors.canvas, opacity: 0.35 }} /> : null}
        {step === 'details' ? (
          <View
            pointerEvents="none"
            accessible
            accessibilityLabel="Pino do endereço. Arraste o mapa para ajustar."
            style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', transform: [{ translateY: -30 }] }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 6px rgba(0,0,0,0.25)' }}>
                {resolvingPin ? <ActivityIndicator color="#FFFFFF" size="small" /> : <PinIcon size={20} weight="fill" color="#FFFFFF" />}
              </View>
              <View style={{ width: 3, height: 14, backgroundColor: colors.brand }} />
              <View style={{ width: 12, height: 5, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.25)' }} />
            </View>
          </View>
        ) : null}
      </View>

      <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
        <View style={{ backgroundColor: colors.canvas, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -24, boxShadow: '0 -2px 12px rgba(0,0,0,0.12)' }}>
          <View style={{ alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: colors.separator, marginTop: Spacing.sm }} />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: step === 'start' ? 320 : 460 }}
            contentContainerStyle={{ padding: Spacing.md, paddingBottom: insets.bottom + Spacing.md, gap: Spacing.md }}>
            {step === 'start' ? (
              <>
                <AppText font="brand" size="title3">
                  Comece pelo CEP
                </AppText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <TextField
                      value={address.cep}
                      onChangeText={onCEPChange}
                      mask="cep"
                      placeholder="00000-000"
                      keyboardType="number-pad"
                      textContentType="postalCode"
                      autoComplete="postal-code"
                      accessibilityLabel="CEP"
                      style={{ fontSize: 20, fontFamily: 'Inter-SemiBold', backgroundColor: colors.surface }}
                    />
                  </View>
                  {lookingUp ? <ActivityIndicator color={colors.textSecondary} /> : null}
                </View>
                {cepError ? <ErrorLine text={cepError} /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.separator }} />
                  <AppText size="footnote" tone="secondary">
                    ou
                  </AppText>
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.separator }} />
                </View>
                <View style={{ flexDirection: 'row' }}>
                  <PrimaryButton title="Usar minha localização" onPress={() => useCurrentLocation()} loading={locating} />
                </View>
                {locationError ? <ErrorLine text={locationError} /> : null}
              </>
            ) : (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }}>
                  <IconBadge icon={MapPinIcon} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText weight="semibold">{address.street || 'Arraste o mapa até o local'}</AppText>
                    {place ? (
                      <AppText size="footnote" tone="secondary">
                        {place}
                      </AppText>
                    ) : null}
                    <AppText size="caption" tone="tertiary">
                      Pino no lugar errado? Arraste o mapa.
                    </AppText>
                  </View>
                  {isNew ? (
                    <Touchable onPress={() => setStep('start')} accessibilityRole="button" style={{ padding: Spacing.xs }}>
                      <AppText size="footnote" weight="semibold" tone="brand">
                        Trocar CEP
                      </AppText>
                    </Touchable>
                  ) : null}
                </View>
                <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  <View style={{ width: 110 }}>
                    <TextField ref={numberRef} value={address.number} onChangeText={(number) => update({ number })} placeholder="Número" keyboardType="numbers-and-punctuation" maxLength={10} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField value={address.complement} onChangeText={(complement) => update({ complement })} placeholder="Complemento (opcional)" maxLength={60} />
                  </View>
                </View>
                <TextField value={address.reference} onChangeText={(reference) => update({ reference })} placeholder="Ponto de referência (opcional)" maxLength={120} />
                {!address.neighborhood ? (
                  <TextField value={address.neighborhood} onChangeText={(neighborhood) => update({ neighborhood })} placeholder="Bairro" maxLength={60} />
                ) : null}

                <View style={{ gap: Spacing.sm }}>
                  <AppText size="subheadline" weight="semibold">
                    Tipo de local
                  </AppText>
                  <Segmented<PlaceType> label="Tipo de local" options={PLACE_TYPES} value={address.placeType} onChange={(placeType) => update({ placeType })} />
                  {address.placeType === 'outro' ? (
                    <TextField value={nickname} onChangeText={setNickname} placeholder="Apelido (ex.: Casa da mãe, Sítio)" maxLength={30} />
                  ) : address.placeType === 'obra' ? (
                    <AppText size="caption" tone="secondary">
                      Em obra, diga na referência onde o entregador chega (portão, caçamba, mestre de obras).
                    </AppText>
                  ) : null}
                </View>

                <View style={{ gap: Spacing.sm }}>
                  <AppText size="subheadline" weight="semibold">
                    Quem recebe
                  </AppText>
                  <Segmented
                    label="Quem recebe"
                    options={[
                      { id: 'eu', title: 'Eu' },
                      { id: 'outra', title: 'Outra pessoa' },
                    ]}
                    value={someoneElse ? 'outra' : 'eu'}
                    onChange={(v) => setSomeoneElse(v === 'outra')}
                  />
                  {someoneElse ? (
                    <>
                      <TextField value={address.recipientName} onChangeText={(recipientName) => update({ recipientName })} placeholder="Nome de quem recebe" textContentType="name" autoComplete="name" maxLength={60} />
                      <TextField
                        value={address.recipientPhone}
                        onChangeText={(recipientPhone) => update({ recipientPhone })}
                        mask="phone"
                        placeholder="Celular de quem recebe"
                        keyboardType="phone-pad"
                        textContentType="telephoneNumber"
                        autoComplete="tel"
                      />
                    </>
                  ) : null}
                </View>

                <View style={{ flexDirection: 'row' }}>
                  <PrimaryButton title="Salvar endereço" onPress={save} disabled={!canSave} />
                </View>
                {!isNew ? (
                  <Touchable onPress={confirmDelete} accessibilityRole="button" style={{ alignSelf: 'center', padding: Spacing.sm }}>
                    <AppText weight="semibold" tone="danger">
                      Excluir endereço
                    </AppText>
                  </Touchable>
                ) : null}
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function ErrorLine({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }} accessibilityLiveRegion="polite">
      <WarningCircleIcon size={16} color={colors.dangerText} />
      <AppText size="footnote" tone="danger" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}
