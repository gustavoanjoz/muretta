/**
 * Fontes (pedido do Gustavo): Bricolage Grotesque para marca e destaques,
 * Inter para o texto normal. Arquivos em assets/fonts (licença OFL em docs/licencas/).
 * O nome de cada chave é o nome da família usado em `fontFamily`.
 */
export const fontAssets = {
  'Inter-Regular': require('../../assets/fonts/Inter-Regular.ttf'),
  'Inter-Medium': require('../../assets/fonts/Inter-Medium.ttf'),
  'Inter-SemiBold': require('../../assets/fonts/Inter-SemiBold.ttf'),
  'Inter-Bold': require('../../assets/fonts/Inter-Bold.ttf'),
  'Bricolage-SemiBold': require('../../assets/fonts/BricolageGrotesque-SemiBold.ttf'),
  'Bricolage-Bold': require('../../assets/fonts/BricolageGrotesque-Bold.ttf'),
  'Bricolage-ExtraBold': require('../../assets/fonts/BricolageGrotesque-ExtraBold.ttf'),
};

export type InterWeight = 'regular' | 'medium' | 'semibold' | 'bold';
export type BrandWeight = 'semibold' | 'bold' | 'extrabold';

export const interFamily: Record<InterWeight, string> = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semibold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
};

export const brandFamily: Record<BrandWeight, string> = {
  semibold: 'Bricolage-SemiBold',
  bold: 'Bricolage-Bold',
  extrabold: 'Bricolage-ExtraBold',
};

/**
 * Escala de texto baseada nos estilos do iOS (Dynamic Type no tamanho padrão).
 * O sistema aumenta tudo junto quando a pessoa escolhe letra maior (allowFontScaling).
 */
export const TextSizes = {
  largeTitle: { fontSize: 34, lineHeight: 41 },
  title: { fontSize: 28, lineHeight: 34 },
  title2: { fontSize: 22, lineHeight: 28 },
  title3: { fontSize: 20, lineHeight: 25 },
  headline: { fontSize: 17, lineHeight: 22 },
  body: { fontSize: 17, lineHeight: 22 },
  callout: { fontSize: 16, lineHeight: 21 },
  subheadline: { fontSize: 15, lineHeight: 20 },
  footnote: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 16 },
  caption2: { fontSize: 11, lineHeight: 13 },
} as const;

export type TextSize = keyof typeof TextSizes;
