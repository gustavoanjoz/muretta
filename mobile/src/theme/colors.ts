/**
 * Cores do Zé Reboco (veja docs/DESIGN.md e mobile/README.md).
 *
 * Regra 60-30-10, estilo Revolut em laranja:
 * - 60%: fundo neutro (`canvas`)
 * - 30%: superfícies e texto (`surface`, `text`, `textSecondary`)
 * - 10%: laranja da marca só como acento (`brand`): botão principal, item selecionado, um ícone de destaque.
 * Estados: verde = sucesso, vermelho = erro. Laranja = em andamento.
 *
 * iPhone: neutros iguais às cores de sistema do iOS (systemGroupedBackground etc.), como no app SwiftUI.
 * Android: Material Design 3 comum (pedido do Gustavo). Superfícies do esquema "Neutral" gerado
 * pelo Material Color Utilities com a cor-semente #FF4500 (quase cinza, mantém o 60-30-10) e
 * os papéis do M3 para barra de navegação, indicador e campos.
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
  /** Barra de abas no Android (M3 surfaceContainer). */
  navBar: string;
  /** Pílula atrás do ícone da aba selecionada (indicador do M3, levemente laranja). */
  navIndicator: string;
  /** Ícone da aba selecionada (cor "on" do indicador). */
  navSelectedIcon: string;
  /** Fundo de campos e da barra de busca (M3 surfaceContainerHigh). */
  field: string;
};

export const iosLight: Palette = {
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
  navBar: '#FFFFFF',
  navIndicator: 'rgba(255, 69, 0, 0.14)',
  navSelectedIcon: '#C73600',
  field: 'rgba(118, 118, 128, 0.12)',
};

export const iosDark: Palette = {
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
  onBrand: '#FFFFFF',  navBar: '#1C1C1E',
  navIndicator: 'rgba(255, 69, 0, 0.22)',
  navSelectedIcon: '#FF6A33',
  field: 'rgba(118, 118, 128, 0.24)',
};

/** Material 3, claro. */
export const androidLight: Palette = {
  canvas: '#FFF8F6', // surface
  surface: '#F4ECEA', // surfaceContainer (cartão preenchido)
  surfaceRaised: '#EFE6E4', // surfaceContainerHigh
  text: '#1E1B1A', // onSurface
  textSecondary: '#4A4645', // onSurfaceVariant
  textTertiary: '#7C7674', // outline
  separator: '#CCC5C3', // outlineVariant
  brand: '#FF4500',
  brandText: '#AD2C00', // primary (esquema Fidelity da semente #FF4500)
  brandDeep: '#AD2C00',
  success: '#2E7D32',
  successText: '#1B5E20',
  danger: '#BA1A1A', // error
  dangerText: '#BA1A1A',
  onBrand: '#FFFFFF',
  navBar: '#F4ECEA', // surfaceContainer
  navIndicator: '#FFDBD1', // primaryContainer do esquema Tonal Spot (laranja bem claro)
  navSelectedIcon: '#723523', // onPrimaryContainer
  field: '#EFE6E4', // surfaceContainerHigh
};

/** Material 3, escuro. */
export const androidDark: Palette = {
  canvas: '#161312',
  surface: '#221F1E',
  surfaceRaised: '#2D2928',
  text: '#E9E1DF',
  textSecondary: '#CCC5C3',
  textTertiary: '#968F8E',
  separator: '#4A4645',
  brand: '#FF4500',
  brandText: '#FFB5A0',
  brandDeep: '#AD2C00',
  success: '#81C784',
  successText: '#A5D6A7',
  danger: '#FFB4AB',
  dangerText: '#FFB4AB',
  onBrand: '#FFFFFF',
  navBar: '#221F1E',
  navIndicator: '#723523',
  navSelectedIcon: '#FFDBD1',
  field: '#2D2928',
};

export const light = process.env.EXPO_OS === 'android' ? androidLight : iosLight;
export const dark = process.env.EXPO_OS === 'android' ? androidDark : iosDark;
