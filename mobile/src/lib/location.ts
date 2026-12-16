import * as Location from 'expo-location';

import type { Address } from '../state/account';

/** "Usar minha localização" e endereço do pino, pelo geocodificador do próprio aparelho (grátis, sem chave). */

const UF_BY_NAME: Record<string, string> = {
  acre: 'AC', alagoas: 'AL', amapa: 'AP', amazonas: 'AM', bahia: 'BA', ceara: 'CE', 'distrito federal': 'DF',
  'espirito santo': 'ES', goias: 'GO', maranhao: 'MA', 'mato grosso': 'MT', 'mato grosso do sul': 'MS',
  'minas gerais': 'MG', para: 'PA', paraiba: 'PB', parana: 'PR', pernambuco: 'PE', piaui: 'PI',
  'rio de janeiro': 'RJ', 'rio grande do norte': 'RN', 'rio grande do sul': 'RS', rondonia: 'RO', roraima: 'RR',
  'santa catarina': 'SC', 'sao paulo': 'SP', sergipe: 'SE', tocantins: 'TO',
};

/** O Android devolve o nome do estado ("São Paulo"); o iPhone, a sigla. */
export function toUF(region?: string | null): string {
  if (!region) return '';
  if (region.length === 2) return region.toUpperCase();
  const key = region
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^estado d[eo] /, '')
    .trim();
  return UF_BY_NAME[key] ?? region;
}

export class LocationError extends Error {}

const MESSAGES = {
  denied: 'Sem permissão de localização. Libere nos Ajustes do aparelho.',
  unavailable: 'Não conseguimos achar sua localização agora. Tente de novo ou digite o CEP.',
  notFound: 'Não achamos um endereço para essa localização. Digite o CEP.',
};

export async function currentPosition(): Promise<{ latitude: number; longitude: number }> {
  const permission = await Location.requestForegroundPermissionsAsync().catch(() => null);
  if (!permission?.granted) throw new LocationError(MESSAGES.denied);
  try {
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return position.coords;
  } catch {
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    if (last) return last.coords;
    throw new LocationError(MESSAGES.unavailable);
  }
}

/** Endereço do ponto (pino ou posição atual). Mantém número e o resto que a pessoa digitou. */
export async function addressAt(point: { latitude: number; longitude: number }, base: Address, overwriteNumber = false): Promise<Address> {
  const places = await Location.reverseGeocodeAsync(point).catch(() => []);
  const place = places[0];
  if (!place) throw new LocationError(MESSAGES.notFound);
  return {
    ...base,
    street: place.street ?? base.street,
    number: overwriteNumber || !base.number ? (place.streetNumber ?? base.number) : base.number,
    neighborhood: place.district ?? place.subregion ?? base.neighborhood,
    city: place.city ?? base.city,
    state: toUF(place.region) || base.state,
    cep: place.postalCode ? place.postalCode.replace(/\D/g, '').replace(/^(\d{5})(\d{3})$/, '$1-$2') : base.cep,
    lat: point.latitude,
    lng: point.longitude,
    remoteId: undefined,
  };
}

export async function currentAddress(base: Address): Promise<Address> {
  return addressAt(await currentPosition(), base, true);
}

/** Ponto no mapa a partir do endereço (rua, cidade, UF, CEP). */
export async function coordinateFor(address: Address): Promise<{ latitude: number; longitude: number } | null> {
  const text = [address.street, address.number, address.neighborhood, address.city, address.state, address.cep, 'Brasil'].filter(Boolean).join(', ');
  const results = await Location.geocodeAsync(text).catch(() => []);
  return results[0] ? { latitude: results[0].latitude, longitude: results[0].longitude } : null;
}

/** Busca de endereço pelo CEP no ViaCEP (gratuito, sem chave): https://viacep.com.br */
export async function lookupCEP(cep: string): Promise<{ street: string; neighborhood: string; city: string; state: string }> {
  const digits = cep.replace(/\D/g, '');
  if (digits.length !== 8) throw new LocationError('O CEP precisa ter 8 números.');
  let data: { logradouro?: string; bairro?: string; localidade?: string; uf?: string; erro?: boolean | string };
  try {
    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    data = await response.json();
  } catch {
    throw new LocationError('Não deu para buscar o CEP agora. Preencha à mão.');
  }
  if (data.erro === true || data.erro === 'true') throw new LocationError('CEP não encontrado. Confira ou preencha à mão.');
  return { street: data.logradouro ?? '', neighborhood: data.bairro ?? '', city: data.localidade ?? '', state: data.uf ?? '' };
}
