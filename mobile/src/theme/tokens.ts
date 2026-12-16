const isAndroid = process.env.EXPO_OS === 'android';

/** Ritmo de 4/8 pt, igual ao app SwiftUI (o M3 usa a mesma grade de 4 dp). */
export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/**
 * Cantos. iPhone: cartões de 20 pt (estilo do app SwiftUI).
 * Android: escala de formas do M3 (cartão = medium 12 dp, quadrados de categoria = large 16 dp,
 * busca e chips em pílula).
 */
export const Radius = {
  card: isAndroid ? 12 : 20,
  field: isAndroid ? 16 : 12,
  pill: 999,
} as const;

/** Alvo de toque mínimo: 44 pt no iOS, 48 dp no Android (M3). */
export const MinTouch = isAndroid ? 48 : 44;
