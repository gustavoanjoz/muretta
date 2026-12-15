import { NativeTabs } from 'expo-router/unstable-native-tabs';
import type { ImageSourcePropType } from 'react-native';

import { cartCount, useCart } from '../../state/cart';
import { isFinished } from '../../state/delivery';
import { useOrders } from '../../state/orders';
import { interFamily, useTheme } from '../../theme';

const isAndroid = process.env.EXPO_OS === 'android';

/**
 * Ícone da aba. iPhone: sempre o Phosphor "fill" (padrão do iOS).
 * Android: contorno quando não selecionada e cheio quando selecionada (padrão do M3).
 */
function tabIcon(outline: ImageSourcePropType, fill: ImageSourcePropType) {
  return isAndroid ? { default: outline, selected: fill } : fill;
}

const icons = {
  home: tabIcon(require('../../../assets/tabs/house.png'), require('../../../assets/tabs/house-fill.png')),
  cart: tabIcon(require('../../../assets/tabs/shopping-cart.png'), require('../../../assets/tabs/shopping-cart-fill.png')),
  orders: tabIcon(require('../../../assets/tabs/receipt.png'), require('../../../assets/tabs/receipt-fill.png')),
  search: require('../../../assets/tabs/magnifying-glass.png'),
};

/**
 * Abas nativas: no iPhone com iOS 26 viram a barra de vidro (Liquid Glass);
 * no Android, a barra de navegação do Material 3 (indicador em pílula, rótulos sempre visíveis).
 * Ícones Phosphor exportados como PNG em assets/tabs.
 */
export default function TabsLayout() {
  const { colors } = useTheme();
  const inCart = useCart((s) => cartCount(s.items));
  const active = useOrders((s) => s.orders.filter((o) => !isFinished(o.status)).length);
  const selectedIcon = isAndroid ? colors.navSelectedIcon : colors.brandText;
  return (
    <NativeTabs
      // iPhone: aba selecionada na cor da marca com contraste (#C73600 claro / #FF6A33 escuro).
      tintColor={isAndroid ? colors.text : colors.brandText}
      iconColor={{ default: colors.textSecondary, selected: selectedIcon }}
      labelStyle={{
        default: { fontFamily: interFamily.medium, fontSize: 12, color: colors.textSecondary },
        selected: { fontFamily: interFamily.semibold, fontSize: 12, color: isAndroid ? colors.text : colors.brandText },
      }}
      backgroundColor={isAndroid ? colors.navBar : undefined}
      indicatorColor={isAndroid ? colors.navIndicator : undefined}
      rippleColor={isAndroid ? colors.navIndicator : undefined}
      labelVisibilityMode={isAndroid ? 'labeled' : undefined}
      minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="(inicio)">
        <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.home} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="carrinho">
        <NativeTabs.Trigger.Label>Carrinho</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.cart} renderingMode="template" />
        {inCart > 0 ? <NativeTabs.Trigger.Badge>{String(inCart)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pedidos">
        <NativeTabs.Trigger.Label>Pedidos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.orders} renderingMode="template" />
        {active > 0 ? <NativeTabs.Trigger.Badge>{String(active)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
      {/* No iOS 26 a aba de busca fica separada, à direita da barra de vidro. */}
      <NativeTabs.Trigger name="busca" role="search">
        <NativeTabs.Trigger.Label>Busca</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.search} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
