import { useEffect, useRef } from 'react';
import MapView from 'react-native-maps';

import type { AddressMapProps } from './AddressMap.types';

/** iPhone: Apple Maps (padrão do sistema, sem chave nem custo). O pino é desenhado por cima, no centro. */
export function AddressMap({ center, centerKey, interactive, onMoveEnd }: AddressMapProps) {
  const ref = useRef<MapView>(null);
  useEffect(() => {
    ref.current?.animateToRegion({ ...center, latitudeDelta: 0.004, longitudeDelta: 0.004 }, 400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerKey]);
  return (
    <MapView
      ref={ref}
      style={{ flex: 1 }}
      initialRegion={{ ...center, latitudeDelta: 0.06, longitudeDelta: 0.06 }}
      showsUserLocation
      scrollEnabled={interactive}
      zoomEnabled={interactive}
      rotateEnabled={false}
      pitchEnabled={false}
      onRegionChangeComplete={(region, details) => {
        if (details?.isGesture) onMoveEnd({ latitude: region.latitude, longitude: region.longitude });
      }}
    />
  );
}
