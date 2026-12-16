import { type ComponentType, type Ref, useEffect, useMemo, useRef } from 'react';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { AndroidWebViewProps } from 'react-native-webview/lib/WebViewTypes';

import type { AddressMapProps } from './AddressMap.types';

type MapWebViewHandle = { injectJavaScript: (script: string) => void };
// Os tipos do pacote juntam as props de iOS, Android e Windows e viram `never` no TS 6; aqui só o Android importa.
const MapWebView = WebView as unknown as ComponentType<AndroidWebViewProps & { ref?: Ref<MapWebViewHandle> }>;

/**
 * Android: mapa do OpenStreetMap (Leaflet) numa WebView. O Google Maps no Android exige chave com
 * cobrança ativada, e o app é 100% gratuito. O pino é desenhado por cima, no centro.
 */
export function AddressMap({ center, centerKey, interactive, onMoveEnd }: AddressMapProps) {
  const ref = useRef<MapWebViewHandle>(null);
  const html = useMemo(
    () => `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{margin:0;height:100%;background:#e8e4e0}.leaflet-control-attribution{font-size:9px}</style></head>
<body><div id="map"></div><script>
var map=L.map('map',{zoomControl:false}).setView([${center.latitude},${center.longitude}],13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
var auto=false;
function setCenter(lat,lng){auto=true;map.flyTo([lat,lng],18,{duration:0.4});}
function setInteractive(on){['dragging','touchZoom','doubleClickZoom','scrollWheelZoom','boxZoom','keyboard'].forEach(function(h){on?map[h].enable():map[h].disable();});}
map.on('moveend',function(){if(auto){auto=false;return;}var c=map.getCenter();window.ReactNativeWebView.postMessage(JSON.stringify({lat:c.lat,lng:c.lng}));});
</script></body></html>`,
    // O HTML é criado uma vez; depois o mapa só recebe comandos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    ref.current?.injectJavaScript(`setCenter(${center.latitude},${center.longitude});true;`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerKey]);

  useEffect(() => {
    ref.current?.injectJavaScript(`setInteractive(${interactive});true;`);
  }, [interactive]);

  return (
    <MapWebView
      ref={ref}
      source={{ html, baseUrl: 'https://ze-reboco-api.ze-reboco-api.workers.dev/' }}
      style={{ flex: 1 }}
      originWhitelist={['*']}
      overScrollMode="never"
      onLoadEnd={() => {
        ref.current?.injectJavaScript(`setInteractive(${interactive});${centerKey ? `setCenter(${center.latitude},${center.longitude});` : ''}true;`);
      }}
      onMessage={(event: WebViewMessageEvent) => {
        try {
          const { lat, lng } = JSON.parse(event.nativeEvent.data) as { lat: number; lng: number };
          if (interactive) onMoveEnd({ latitude: lat, longitude: lng });
        } catch {
          // Mensagem inválida: ignora.
        }
      }}
    />
  );
}
