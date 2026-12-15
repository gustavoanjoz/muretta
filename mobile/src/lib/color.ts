/** "#RRGGBB" válido ou null. */
export function parseHex(hex?: string | null): string | null {
  if (!hex) return null;
  const digits = hex.trim().replace('#', '');
  return /^[0-9a-fA-F]{6}$/.test(digits) ? `#${digits}` : null;
}

/** Cor com transparência: withAlpha('#FF4500', 0.2) → 'rgba(255, 69, 0, 0.2)'. */
export function withAlpha(hex: string, alpha: number): string {
  const value = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}
