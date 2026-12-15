import { Text } from 'react-native';

import { moneyParts, formatMoney } from '../lib/money';
import { interFamily, type InterWeight, type TextSize, TextSizes, useTheme } from '../theme';

const smaller: Record<TextSize, TextSize> = {
  largeTitle: 'title2',
  title: 'title3',
  title2: 'headline',
  title3: 'subheadline',
  headline: 'subheadline',
  body: 'subheadline',
  callout: 'footnote',
  subheadline: 'footnote',
  footnote: 'caption2',
  caption: 'caption2',
  caption2: 'caption2',
};

/** Preço com "R$" bem menor e cinza, número inteiro em destaque e centavos um pouco menores. */
export function PriceText({ cents, size = 'body', weight = 'semibold' }: { cents: number; size?: TextSize; weight?: InterWeight }) {
  const { colors } = useTheme();
  const { currency, main, decimals } = moneyParts(cents);
  return (
    <Text accessible accessibilityLabel={formatMoney(cents)} maxFontSizeMultiplier={2} style={{ color: colors.text }}>
      <Text style={[TextSizes[smaller[smaller[size]]], { fontFamily: interFamily.medium, color: colors.textSecondary }]}>{currency} </Text>
      <Text style={[TextSizes[size], { fontFamily: interFamily[weight] }]}>{main}</Text>
      <Text style={[TextSizes[smaller[size]], { fontFamily: interFamily[weight] }]}>{decimals}</Text>
    </Text>
  );
}
