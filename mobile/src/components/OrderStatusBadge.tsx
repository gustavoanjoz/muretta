import { View } from 'react-native';

import { withAlpha } from '../lib/color';
import type { OrderStatus } from '../state/delivery';
import { useTheme } from '../theme';
import { CheckCircleIcon, HouseIcon, type Icon, MopedIcon, PackageIcon, XCircleIcon } from './icons';

export const STATUS_ICONS: Record<OrderStatus, Icon> = {
  received: CheckCircleIcon,
  preparing: PackageIcon,
  onTheWay: MopedIcon,
  delivered: HouseIcon,
  canceled: XCircleIcon,
};

/** Cor de cada estado: laranja = em andamento, verde = entregue, vermelho = cancelado. */
export function useStatusColor(status: OrderStatus): string {
  const { colors } = useTheme();
  if (status === 'delivered') return colors.successText;
  if (status === 'canceled') return colors.dangerText;
  return colors.brandText;
}

export function OrderStatusBadge({ status, size = 40 }: { status: OrderStatus; size?: number }) {
  const color = useStatusColor(status);
  const StatusIcon = STATUS_ICONS[status];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: withAlpha(color, 0.14), alignItems: 'center', justifyContent: 'center' }}>
      <StatusIcon size={size * 0.5} weight="fill" color={color} />
    </View>
  );
}
