import * as Location from 'expo-location';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { ApiError } from '../api/errors';
import { apiClient, useBackend } from './backend';
import { appStorage } from './storage';

/** Tipo de local da entrega (`place_type` da API). */
export type PlaceType = 'casa' | 'obra' | 'loja' | 'outro';

export const PLACE_TYPES: { id: PlaceType; title: string }[] = [
  { id: 'casa', title: 'Casa' },
  { id: 'obra', title: 'Obra' },
  { id: 'loja', title: 'Loja' },
  { id: 'outro', title: 'Outro' },
];

export type Address = {
  id: string;
  label: string;
  placeType: PlaceType;
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  /** Ponto de referência ("portão azul"). */
  reference: string;
  /** Quem recebe. Vazio = o próprio cliente. */
  recipientName: string;
  recipientPhone: string;
  /** Preenchidos quando o endereço vai para o servidor. */
  remoteId?: string;
  lat?: number;
  lng?: number;
};

export type Profile = { name: string; phone: string; email: string };

export function newAddress(): Address {
  return {
    id: `a_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    label: 'Casa',
    placeType: 'casa',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    reference: '',
    recipientName: '',
    recipientPhone: '',
  };
}

/** "Rua X, 123 - Apto 4" */
export function addressFirstLine(a: Address): string {
  return `${a.street}, ${a.number}${a.complement ? ` - ${a.complement}` : ''}`;
}

/** "Bairro, Cidade - UF" */
export function addressSecondLine(a: Address): string {
  const parts: string[] = [];
  if (a.neighborhood) parts.push(a.neighborhood);
  if (a.city) parts.push(a.state ? `${a.city} - ${a.state}` : a.city);
  return parts.join(', ');
}

export function addressFormatted(a: Address): string {
  return [addressFirstLine(a), addressSecondLine(a)].filter(Boolean).join(', ');
}

export function addressIsValid(a: Address): boolean {
  return !!a.street.trim() && !!a.number.trim() && !!a.neighborhood.trim();
}

type AccountState = {
  profile: Profile;
  addresses: Address[];
  selectedAddressId: string | null;
  setProfile: (profile: Profile) => void;
  /** Salva (novo ou editado). Um endereço novo passa a ser o escolhido. */
  saveAddress: (address: Address) => void;
  deleteAddress: (id: string) => void;
  selectAddress: (id: string) => void;
  reset: () => void;
};

/** Perfil e endereços do usuário, guardados no aparelho (iguais ao AccountStore do SwiftUI). */
export const useAccount = create<AccountState>()(
  persist(
    (set, get) => ({
      profile: { name: '', phone: '', email: '' },
      addresses: [],
      selectedAddressId: null,
      setProfile: (profile) => set({ profile }),
      saveAddress: (address) => {
        const { addresses } = get();
        const exists = addresses.some((a) => a.id === address.id);
        set(
          exists
            ? { addresses: addresses.map((a) => (a.id === address.id ? address : a)) }
            : { addresses: [...addresses, address], selectedAddressId: address.id },
        );
      },
      deleteAddress: (id) => {
        const addresses = get().addresses.filter((a) => a.id !== id);
        const selected = get().selectedAddressId;
        set({ addresses, selectedAddressId: selected === id ? (addresses[0]?.id ?? null) : selected });
      },
      selectAddress: (id) => set({ selectedAddressId: id }),
      reset: () => set({ profile: { name: '', phone: '', email: '' }, addresses: [], selectedAddressId: null }),
    }),
    { name: 'account', storage: appStorage, partialize: (s) => ({ profile: s.profile, addresses: s.addresses, selectedAddressId: s.selectedAddressId }) },
  ),
);

export function selectedAddress(state: Pick<AccountState, 'addresses' | 'selectedAddressId'>): Address | undefined {
  return state.addresses.find((a) => a.id === state.selectedAddressId) ?? state.addresses[0];
}

/** Hook do endereço escolhido (ou o primeiro). */
export function useSelectedAddress(): Address | undefined {
  return useAccount((s) => selectedAddress(s));
}

/** Preenche latitude e longitude pelo geocodificador do próprio aparelho (gratuito, sem chave). */
export async function geocoded(address: Address): Promise<Address> {
  if (address.lat !== undefined && address.lng !== undefined) return address;
  const query = [address.street, address.number, address.neighborhood, address.city, address.state, 'Brasil']
    .filter(Boolean)
    .join(', ');
  const results = await Location.geocodeAsync(query).catch(() => []);
  const first = results[0];
  if (!first) throw new ApiError('server', 'geocode_failed');
  return { ...address, lat: first.latitude, lng: first.longitude };
}

/** Garante que o endereço existe no servidor (com latitude e longitude) e devolve a versão atualizada. */
export async function ensureRemoteAddress(address: Address): Promise<Address> {
  if (!useBackend.getState().token) throw new ApiError('not_logged_in');
  if (address.remoteId) return address;
  const located = await geocoded(address);
  const created = await apiClient().send<{ id: string }>('POST', 'v1/me/addresses', {
    body: {
      label: located.label,
      street: located.street,
      number: located.number,
      complement: located.complement || undefined,
      district: located.neighborhood,
      city: located.city,
      state: located.state,
      cep: located.cep.replace(/\D/g, ''),
      lat: located.lat ?? 0,
      lng: located.lng ?? 0,
      reference: located.reference || undefined,
      recipientName: located.recipientName || undefined,
      recipientPhone: located.recipientPhone.replace(/\D/g, '') || undefined,
      placeType: located.placeType,
    },
  });
  const saved = { ...located, remoteId: created.id };
  useAccount.getState().saveAddress(saved);
  return saved;
}
