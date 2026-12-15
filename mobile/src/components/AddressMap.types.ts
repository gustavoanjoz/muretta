export type LatLng = { latitude: number; longitude: number };

export type AddressMapProps = {
  /** Ponto para onde o mapa vai. Muda `centerKey` para animar de novo até ele. */
  center: LatLng;
  centerKey: number;
  /** false: mapa parado (antes do CEP ou da localização). */
  interactive: boolean;
  /** A pessoa arrastou o mapa e soltou: novo ponto sob o pino. */
  onMoveEnd: (point: LatLng) => void;
};

/** Centro de São Paulo enquanto não há ponto. */
export const FALLBACK_CENTER: LatLng = { latitude: -23.5505, longitude: -46.6333 };
