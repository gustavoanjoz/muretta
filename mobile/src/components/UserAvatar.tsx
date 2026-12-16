import { Image } from 'expo-image';
import { View } from 'react-native';

import { apiClient, useBackend } from '../state/backend';
import { useAvatar } from '../state/avatar';
import { useTheme } from '../theme';
import { UserIcon } from './icons';

/** Foto do perfil: a da conta (servidor), senão a do aparelho, senão o ícone de usuário. */
export function UserAvatar({ size = 40, onBrand }: { size?: number; onBrand?: boolean }) {
  const { colors } = useTheme();
  const token = useBackend((s) => s.token);
  const hasRemote = useBackend((s) => !!s.user?.hasAvatar);
  const version = useBackend((s) => s.avatarVersion);
  const localUri = useAvatar((s) => s.localUri);
  const source =
    token && hasRemote
      ? { uri: `${apiClient().url('v1/me/avatar')}?v=${version}`, headers: { Authorization: `Bearer ${token}` }, cacheKey: `avatar-${version}` }
      : localUri
        ? { uri: localUri }
        : null;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: onBrand ? 'rgba(255,255,255,0.22)' : colors.field,
      }}>
      {source ? (
        <Image source={source} style={{ width: size, height: size }} contentFit="cover" transition={150} />
      ) : (
        <UserIcon size={size * 0.5} weight="bold" color={onBrand ? '#FFFFFF' : colors.textSecondary} />
      )}
    </View>
  );
}
