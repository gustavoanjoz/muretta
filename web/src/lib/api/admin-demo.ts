// Fila simulada. Lojas, pessoas e CNPJs são inventados (CNPJs com letras, para não cair no de uma empresa real).
import { DEMO_INPUT_KEY, DEMO_KEY, type Application, type ApplicationInput } from './applications';
import type { AdminApi, ApplicationDetail, Registry } from './admin';
import { lookupCnpj } from '@/app/lib/consulta';

const HOUR = 3_600_000;
const DECISIONS = 'mu_equipe_decisoes';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fachada desenhada em SVG, para a demonstração não usar foto de loja real. */
function facade(name: string, wall: string, awning: string, dark = false) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#bcd6e6"/><rect y="90" width="400" height="260" fill="${wall}"/><rect y="350" width="400" height="50" fill="#8d8d8d"/><rect x="20" y="110" width="360" height="66" rx="4" fill="${awning}"/><text x="200" y="154" font-family="Arial" font-size="${name.length > 14 ? 28 : 36}" font-weight="700" fill="#fff" text-anchor="middle">${name}</text><rect x="40" y="206" width="130" height="144" fill="#3d4a52"/><rect x="230" y="206" width="130" height="90" fill="#dbe9ef"/>${dark ? '<rect width="400" height="400" fill="#000" opacity=".78"/>' : ''}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function cnpj(base: string) {
  const dv = (c: string) => {
    let sum = 0;
    for (let i = c.length - 1, w = 2; i >= 0; i--, w = w === 9 ? 2 : w + 1) sum += (c.charCodeAt(i) - 48) * w;
    return sum % 11 < 2 ? 0 : 11 - (sum % 11);
  };
  const d = dv(base);
  return `${base}${d}${dv(base + d)}`;
}

const week = (to: string, sat = '13:00') => [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opens_at: '08:00', closes_at: weekday === 6 ? sat : to }));

interface Seed {
  hours: number; code: string; name: string; legal: string; base: string; photo: string; cats: string[];
  address: ApplicationInput['address']; owner: [string, string, string]; radius: number; fee: number;
  registry?: Partial<Registry> | null; extra?: Partial<Application>;
}

const seeds: Seed[] = [
  {
    hours: 52, code: '4817', name: 'Casa do Reparo', legal: 'Casa do Reparo Materiais Ltda', base: 'M1C7RP450001', photo: facade('Casa do Reparo', '#d9c9a8', '#31537a'),
    cats: ['ferramentas', 'hidraulica', 'eletrica'], radius: 6, fee: 890, owner: ['Joana Prado', 'joana@casadoreparo.example', '11955550101'],
    address: { cep: '05410001', street: 'Rua dos Exemplos', number: '412', complement: null, district: 'Pinheiros', city: 'São Paulo', state: 'SP' },
  },
  {
    hours: 27, code: '5290', name: 'Tintas Horizonte', legal: 'Horizonte Comércio de Tintas Ltda', base: 'H8T2ZN310001', photo: facade('Tintas Horizonte', '#e7ddd0', '#8a3b3b', true),
    cats: ['tintas'], radius: 10, fee: 1200, owner: ['Paulo Nery', 'paulo@tintashorizonte.example', '11955550102'],
    address: { cep: '09010100', street: 'Avenida Modelo', number: '88', complement: 'Loja 2', district: 'Centro', city: 'Santo André', state: 'SP' },
    registry: { number: '90', address: 'Avenida Modelo, 90, Centro, Santo André (SP), CEP 09010-100' },
  },
  {
    hours: 20, code: '5334', name: 'Elétrica Farol', legal: 'Farol Materiais Elétricos Ltda', base: 'F4R0LK120001', photo: facade('Elétrica Farol', '#cfd6d2', '#2f6b4f'),
    cats: ['eletrica', 'iluminacao'], radius: 5, fee: 0, owner: ['Rita Campos', 'rita@eletricafarol.example', '11955550103'],
    address: { cep: '06010010', street: 'Rua da Amostra', number: '1500', complement: null, district: 'Centro', city: 'Osasco', state: 'SP' },
    extra: { last_requests: [{ section: 'entrega', message: 'O horário de sábado estava até 23:00. Confira se está certo.' }] },
  },
  {
    hours: 5, code: '5401', name: 'Depósito Boa Obra', legal: 'Boa Obra Depósito de Materiais Ltda', base: 'B0A9BR770001', photo: facade('Boa Obra', '#d6b79a', '#4a4a4a'),
    cats: ['casa', 'ferragens', 'hidraulica'], radius: 12, fee: 1590, owner: ['Carlos Lima', 'carlos@boaobra.example', '11955550104'],
    address: { cep: '07010020', street: 'Rua do Teste', number: '73', complement: null, district: 'Macedo', city: 'Guarulhos', state: 'SP' },
    registry: { situation: 'BAIXADA' },
  },
  {
    hours: 1, code: '5422', name: 'Verde Quintal', legal: 'Verde Quintal Jardinagem Ltda', base: 'V3RDQT980001', photo: facade('Verde Quintal', '#dfe3cf', '#3f7a3a'),
    cats: ['jardim', 'utilidades'], radius: 4, fee: 690, owner: ['Lúcia Teles', 'lucia@verdequintal.example', '11955550105'],
    address: { cep: '04010030', street: 'Rua do Ensaio', number: '9', complement: null, district: 'Vila Mariana', city: 'São Paulo', state: 'SP' },
    registry: null,
  },
  {
    hours: 74, code: '4702', name: 'Ferragens Norte', legal: 'Norte Ferragens Ltda', base: 'N0RT5F660001', photo: facade('Ferragens Norte', '#c9c2d6', '#5a4a86'),
    cats: ['ferragens', 'ferramentas'], radius: 7, fee: 990, owner: ['Davi Rocha', 'davi@ferragensnorte.example', '11955550106'],
    address: { cep: '02010040', street: 'Rua da Prova', number: '210', complement: null, district: 'Santana', city: 'São Paulo', state: 'SP' },
    extra: { status: 'changes_requested', requests: [{ section: 'loja', message: 'A foto é de um produto. Envie uma da fachada.' }] },
  },
];

const start = Date.now();
const base: ApplicationDetail[] = seeds.map((s) => {
  const id = `demo-${s.code}`;
  const input: ApplicationInput = {
    company: { cnpj: cnpj(s.base), legal_name: s.legal, phone: s.owner[2].replace('9', '') },
    address: s.address,
    store: { name: s.name, category_ids: s.cats, logo: s.photo },
    delivery: { delivery_radius_km: s.radius, prep_minutes: 25, min_order_cents: 0, delivery_fee_cents: s.fee, car_delivery_fee_cents: null, free_delivery_over_cents: null, hours: week('18:00') },
    owner: { name: s.owner[0], email: s.owner[1], phone: s.owner[2] },
  };
  const a = s.address;
  return {
    id, code: s.code, status: 'in_review', submitted_at: new Date(start - s.hours * HOUR).toISOString(),
    store_name: s.name, owner_email: s.owner[1], requests: [], reject_reason: null, ...s.extra,
    city: a.city, state: a.state, logo: s.photo, input,
    registry: s.registry === null ? null : {
      situation: 'ATIVA', legal_name: s.legal, cep: a.cep, number: a.number,
      address: `${a.street}, ${a.number}, ${a.district}, ${a.city} (${a.state}), CEP ${a.cep.slice(0, 5)}-${a.cep.slice(5)}`, ...s.registry,
    },
  };
});

const read = <T,>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; } catch { return null; }
};

/** O cadastro que a pessoa enviou em /cadastro neste navegador entra na fila junto com os exemplos. */
function own(): ApplicationDetail | null {
  const app = read<Application>(DEMO_KEY);
  const input = read<ApplicationInput>(DEMO_INPUT_KEY);
  if (!app || !input) return null;
  return { ...app, city: input.address.city, state: input.address.state, logo: input.store.logo, input, registry: null };
}

function all(): ApplicationDetail[] {
  const done = read<Record<string, Partial<Application>>>(DECISIONS) ?? {};
  const mine = own();
  return [...base.map((a) => ({ ...a, ...done[a.id] })), ...(mine ? [mine] : [])];
}

async function find(id: string) {
  const app = all().find((a) => a.id === id);
  if (!app) throw new Error('not_found');
  return app;
}

export const adminDemo: AdminApi = {
  mode: 'demo',
  async list() { return all(); },
  async get(id) {
    const app = await find(id);
    if (id.startsWith('demo-')) return app;
    const r = await lookupCnpj(app.input.company.cnpj, new AbortController().signal);
    if (r.status !== 'found') return app;
    const d = r.data;
    return {
      ...app,
      registry: {
        situation: d.situation, legal_name: d.legalName, cep: d.cep.replace(/\D/g, ''), number: d.number,
        address: `${d.street}, ${d.number || 'S/N'}, ${d.district}, ${d.city} (${d.state}), CEP ${d.cep}`,
      },
    };
  },
  async decide(id, decision) {
    await wait(400);
    const app = await find(id);
    if (app.status !== 'in_review') throw new Error('already_decided');
    const change: Partial<Application> = {
      status: decision.status,
      requests: decision.status === 'changes_requested' ? decision.requests : [],
      reject_reason: decision.status === 'rejected' ? decision.reject_reason : null,
    };
    if (id.startsWith('demo-')) {
      localStorage.setItem(DECISIONS, JSON.stringify({ ...read<object>(DECISIONS), [id]: change }));
    } else {
      localStorage.setItem(DEMO_KEY, JSON.stringify({ ...read<Application>(DEMO_KEY), ...change }));
    }
    return { ...app, ...change };
  },
  reset: () => localStorage.removeItem(DECISIONS),
};
