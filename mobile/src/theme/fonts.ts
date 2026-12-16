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
 * Escala de texto. Os nomes seguem os estilos do iOS (Dynamic Type no tamanho padrão);
 * no Android cada um vira o estilo equivalente da escala tipográfica do M3.
 * O sistema aumenta tudo junto quando a pessoa escolhe letra maior (allowFontScaling).
 */
const iosSizes = {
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
};

const androidSizes: typeof iosSizes = {
  largeTitle: { fontSize: 32, lineHeight: 40 }, // headlineLarge
  title: { fontSize: 28, lineHeight: 36 }, // headlineMedium
  title2: { fontSize: 24, lineHeight: 32 }, // headlineSmall
  title3: { fontSize: 22, lineHeight: 28 }, // titleLarge
  headline: { fontSize: 16, lineHeight: 24 }, // titleMedium
  body: { fontSize: 16, lineHeight: 24 }, // bodyLarge
  callout: { fontSize: 16, lineHeight: 24 }, // bodyLarge
  subheadline: { fontSize: 14, lineHeight: 20 }, // bodyMedium
  footnote: { fontSize: 12, lineHeight: 16 }, // bodySmall
  caption: { fontSize: 12, lineHeight: 16 }, // labelMedium
  caption2: { fontSize: 11, lineHeight: 16 }, // labelSmall
};

export const TextSizes = process.env.EXPO_OS === 'android' ? androidSizes : iosSizes;

export type TextSize = keyof typeof iosSizes;
