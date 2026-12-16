import { Text, type TextProps } from 'react-native';

import { brandFamily, type BrandWeight, interFamily, type InterWeight, type TextSize, TextSizes, useTheme } from '../theme';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'brand' | 'success' | 'danger' | 'onBrand';

type Props = TextProps & {
  /** Tamanho no padrão do iOS (body, headline, title...). */
  size?: TextSize;
  tone?: Tone;
} & (
    | { font?: 'inter'; weight?: InterWeight }
    | { font: 'brand'; weight?: BrandWeight }
  );

/**
 * Texto do app. `font="inter"` (padrão) para texto normal; `font="brand"`
 * (Bricolage Grotesque) para marca, títulos e destaques.
 */
export function AppText({ size = 'body', tone = 'primary', font = 'inter', weight, style, ...rest }: Props) {
  const { colors } = useTheme();
  const fontFamily =
    font === 'brand'
      ? brandFamily[(weight as BrandWeight | undefined) ?? 'bold']
      : interFamily[(weight as InterWeight | undefined) ?? (size === 'headline' ? 'semibold' : 'regular')];
  const color = {
    primary: colors.text,
    secondary: colors.textSecondary,
    tertiary: colors.textTertiary,
    brand: colors.brandText,
    success: colors.successText,
    danger: colors.dangerText,
    onBrand: colors.onBrand,
  }[tone];
  return <Text {...rest} maxFontSizeMultiplier={2} style={[TextSizes[size], { fontFamily, color }, style]} />;
}
