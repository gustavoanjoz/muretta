import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { InfoIcon, MapPinIcon, PaletteIcon, StorefrontIcon, UserIcon } from '../../components/icons';
import { ListRow } from '../../components/ListRow';
import { appearanceTitles, Spacing, useTheme } from '../../theme';

/** Conta: perfil e menu. Cada opção abre a sua subtela. */
export default function AccountScreen() {
  const router = useRouter();
  const { appearance, colors } = useTheme();
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}>
          <UserIcon size={26} weight="bold" color={colors.textSecondary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText font="brand" size="title3">
            Visitante
          </AppText>
          <AppText tone="secondary" size="subheadline">
            Entrar e cadastro chegam no lote de conta
          </AppText>
        </View>
      </Card>

      <Card padded={false}>
        <ListRow icon={UserIcon} title="Seus dados" detail="Em breve" showsSeparator />
        <ListRow icon={MapPinIcon} title="Endereços" detail="Em breve" showsSeparator />
        <ListRow icon={StorefrontIcon} title="Minha loja" detail="Em breve" />
      </Card>

      <Card padded={false}>
        <ListRow icon={PaletteIcon} title="Aparência" detail={appearanceTitles[appearance]} onPress={() => router.push('/conta/aparencia')} showsSeparator />
        <ListRow icon={InfoIcon} title="Sobre" detail="Versão 0.1 (React Native)" trailing={null} />
      </Card>
    </ScrollView>
  );
}
