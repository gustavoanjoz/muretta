import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { interFamily, useTheme } from '../../theme';

/**
 * Abas nativas: no iPhone com iOS 26 viram a barra de vidro (Liquid Glass),
 * no Android a barra de navegação do Material 3.
 * Ícones Phosphor (fill) exportados como PNG em assets/tabs.
 */
export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <NativeTabs
      // Aba selecionada na cor da marca com contraste (#C73600 claro / #FF6A33 escuro).
      tintColor={colors.brandText}
      iconColor={{ default: colors.textSecondary, selected: colors.brandText }}
      labelStyle={{ default: { fontFamily: interFamily.medium, color: colors.textSecondary }, selected: { fontFamily: interFamily.semibold, color: colors.brandText } }}
      backgroundColor={process.env.EXPO_OS === 'android' ? colors.surface : undefined}
      indicatorColor={process.env.EXPO_OS === 'android' ? 'rgba(255, 69, 0, 0.14)' : undefined}
      minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="(inicio)">
        <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('../../../assets/tabs/house-fill.png')} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="carrinho">
        <NativeTabs.Trigger.Label>Carrinho</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('../../../assets/tabs/shopping-cart-fill.png')} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pedidos">
        <NativeTabs.Trigger.Label>Pedidos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('../../../assets/tabs/receipt-fill.png')} renderingMode="template" />
      </NativeTabs.Trigger>
      {/* No iOS 26 a aba de busca fica separada, à direita da barra de vidro. */}
      <NativeTabs.Trigger name="busca" role="search">
        <NativeTabs.Trigger.Label>Busca</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('../../../assets/tabs/magnifying-glass.png')} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
