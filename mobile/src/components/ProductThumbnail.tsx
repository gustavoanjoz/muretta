import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import { useTheme } from '../theme';
import { PackageIcon } from './icons';

/** Foto do produto em fundo branco com borda cinza bem fina; sem foto, ícone de pacote. */
export function ProductThumbnail({ uri, size = 56 }: { uri?: string; size?: number }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const radius = size * 0.22;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        borderCurve: 'continuous',
        overflow: 'hidden',
        borderWidth: 0.5,
        borderColor: colors.separator,
        backgroundColor: uri && !failed ? '#FFFFFF' : colors.field,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {uri && !failed ? (
        <Image source={{ uri }} contentFit="contain" transition={150} onError={() => setFailed(true)} style={{ width: size * 0.88, height: size * 0.88 }} />
      ) : (
        <PackageIcon size={size * 0.42} weight="fill" color={colors.textSecondary} />
      )}
    </View>
  );
}
