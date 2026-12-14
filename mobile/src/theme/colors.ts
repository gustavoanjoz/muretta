/**
 * Cores do Zé Reboco (veja docs/DESIGN.md e mobile/README.md).
 *
 * Regra 60-30-10, estilo Revolut em laranja:
 * - 60%: fundo neutro (`canvas`)
 * - 30%: superfícies e texto (`surface`, `text`, `textSecondary`)
 * - 10%: laranja da marca só como acento (`brand`): botão principal, item selecionado, um ícone de destaque.
 * Estados: verde = sucesso, vermelho = erro. Laranja = em andamento.
 *
 * Os neutros copiam as cores de sistema do iOS (systemGroupedBackground etc.),
 * para o app ficar igual ao SwiftUI no iPhone e coerente no Android.
 */
export type Palette = {
  canvas: string;
  surface: string;
  surfaceRaised: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  separator: string;
  /** #FF4500: ícones, fundo do botão principal (texto em negrito), seleção. Branco sobre ele dá 3,4:1. */
  brand: string;
  /** Texto laranja sobre o fundo (≥ 4,5:1): #C73600 no claro, #FF6A33 no escuro. */
  brandText: string;
  /** Faixas com texto branco comum (5,3:1). */
  brandDeep: string;
  success: string;
  successText: string;
  danger: string;
  dangerText: string;
  onBrand: string;
};

export const light: Palette = {
  canvas: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  text: '#000000',
  textSecondary: '#6C6C70',
  textTertiary: '#8E8E93',
  separator: '#C6C6C8',
  brand: '#FF4500',
  brandText: '#C73600',
  brandDeep: '#C73600',
  success: '#34C759',
  successText: '#248A3D',
  danger: '#FF3B30',
  dangerText: '#D70015',
  onBrand: '#FFFFFF',
};

export const dark: Palette = {
  canvas: '#000000',
  surface: '#1C1C1E',
  surfaceRaised: '#2C2C2E',
  text: '#FFFFFF',
  textSecondary: '#AEAEB2',
  textTertiary: '#8E8E93',
  separator: '#38383A',
  brand: '#FF4500',
  brandText: '#FF6A33',
  brandDeep: '#C73600',
  success: '#30D158',
  successText: '#30DB5B',
  danger: '#FF453A',
  dangerText: '#FF6961',
  onBrand: '#FFFFFF',
};
