import { View } from 'react-native';

import { withAlpha } from '../lib/color';
import { type Stage, stageInfo } from '../state/merchant';
import { useTheme } from '../theme';

export function useStageColor(stage: Stage): string {
  const { colors } = useTheme();
  const tone = stageInfo(stage).tone;
  return tone === 'success' ? colors.successText : tone === 'danger' ? colors.dangerText : tone === 'brand' ? colors.brandText : colors.textSecondary;
}

export function StageBadge({ stage, size = 40 }: { stage: Stage; size?: number }) {
  const color = useStageColor(stage);
  const StageIcon = stageInfo(stage).icon;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: withAlpha(color, 0.14), alignItems: 'center', justifyContent: 'center' }}>
      <StageIcon size={size * 0.5} weight="fill" color={color} />
    </View>
  );
}
