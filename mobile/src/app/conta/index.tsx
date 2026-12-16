import { useRouter } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';

import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { CameraIcon, HardDrivesIcon, InfoIcon, MapPinIcon, PaletteIcon, StorefrontIcon, UserIcon } from '../../components/icons';
import { ListRow } from '../../components/ListRow';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Touchable } from '../../components/Touchable';
import { UserAvatar } from '../../components/UserAvatar';
import { formatPhone } from '../../lib/contact';
import { useAccount } from '../../state/account';
import { pickAvatar, removeAvatar, useAvatar } from '../../state/avatar';
import { isMerchant, SERVER_TITLE, useBackend } from '../../state/backend';
import { logout } from '../../state/session';
import { appearanceTitles, Spacing, useTheme } from '../../theme';

/** Conta: só o perfil e o menu; cada opção abre a sua subtela (regra do Gustavo). */
export default function AccountScreen() {
  const router = useRouter();
  const { appearance, colors } = useTheme();
  const token = useBackend((s) => s.token);
  const user = useBackend((s) => s.user);
  const baseURL = useBackend((s) => s.baseURL);
  const merchant = useBackend(isMerchant);
  const profile = useAccount((s) => s.profile);
  const addressCount = useAccount((s) => s.addresses.length);
  const hasPhoto = useAvatar((s) => !!s.localUri) || !!user?.hasAvatar;

  const name = user?.name || profile.name;
  const contact = user?.email || profile.email || (user?.phone ? formatPhone(user.phone) : profile.phone);

  const choosePhoto = () =>
    Alert.alert('Foto do perfil', token ? 'A foto fica guardada na sua conta.' : 'Sem conta, a foto fica só neste aparelho.', [
      { text: 'Escolher da galeria', onPress: () => void pickAvatar('library') },
      { text: 'Tirar foto', onPress: () => void pickAvatar('camera') },
      ...(hasPhoto ? [{ text: 'Remover foto', style: 'destructive' as const, onPress: () => void removeAvatar() }] : []),
      { text: 'Cancelar', style: 'cancel' as const },
    ]);

  const confirmLogout = () =>
    Alert.alert('Sair da conta?', 'Seus pedidos e endereços continuam neste aparelho.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void logout() },
    ]);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}>
      <View style={{ alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.md }}>
        <Touchable onPress={choosePhoto} accessibilityRole="button" accessibilityLabel={hasPhoto ? 'Trocar foto' : 'Adicionar foto'}>
          <UserAvatar size={88} />
          <View
            style={{
              position: 'absolute',
              right: -2,
              bottom: -2,
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: colors.text,
              borderWidth: 2,
              borderColor: colors.canvas,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <CameraIcon size={14} weight="fill" color={colors.canvas} />
          </View>
        </Touchable>
        {token ? (
          <>
            <AppText font="brand" size="title2" style={{ textAlign: 'center' }}>
              {name || 'Sua conta'}
            </AppText>
            {contact ? <AppText tone="secondary">{contact}</AppText> : null}
          </>
        ) : (
          <>
            <AppText font="brand" size="title2">
              Você não entrou
            </AppText>
            <View style={{ flexDirection: 'row', marginTop: Spacing.xs }}>
              <PrimaryButton title="Entrar ou criar conta" onPress={() => router.push('/entrar')} />
            </View>
          </>
        )}
      </View>

      <Card padded={false}>
        <ListRow icon={UserIcon} title="Seus dados" onPress={() => router.push('/conta/dados')} showsSeparator />
        <ListRow
          icon={MapPinIcon}
          title="Endereços"
          detail={addressCount ? String(addressCount) : undefined}
          onPress={() => router.push({ pathname: '/conta/enderecos', params: { gerenciar: '1' } })}
          showsSeparator={merchant}
        />
        {merchant ? <ListRow icon={StorefrontIcon} title="Minha loja" accent onPress={() => router.push('/loja-painel')} /> : null}
      </Card>

      <Card padded={false}>
        <ListRow icon={PaletteIcon} title="Aparência" detail={appearanceTitles[appearance]} onPress={() => router.push('/conta/aparencia')} showsSeparator />
        <ListRow icon={HardDrivesIcon} title="Servidor" detail={SERVER_TITLE(baseURL)} onPress={() => router.push('/conta/servidor')} showsSeparator />
        <ListRow icon={InfoIcon} title="Sobre o app" onPress={() => router.push('/conta/sobre')} />
      </Card>

      {token ? (
        <Card padded={false}>
          <Touchable onPress={confirmLogout} accessibilityRole="button" style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
            <AppText weight="semibold" tone="danger">
              Sair da conta
            </AppText>
          </Touchable>
        </Card>
      ) : null}
    </ScrollView>
  );
}
