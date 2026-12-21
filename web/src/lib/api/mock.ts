// API simulada, no mesmo formato do contrato. Serve para desenhar e testar o portal antes do
// backend ficar pronto: troca-se por http.ts sem mexer nas telas.
// Gera uma loja grande (~12 mil itens) para o portal já nascer pensando em catálogo de home center.

import base from './okinalar.json';
import type {
  Category, LiveEvent, Me, Metrics, Order, OrderItem, OrderStatus, Product, ProductPage, ProductQuery, Store, Unit,
} from './types';
import type { Api } from './client';

interface Seed { id: string; name: string; unit: string; price: number; cat: string; ean: string | null; img: string }
const seeds = base as Seed[];

// PRNG determinístico: a mesma loja de mentira em todo carregamento.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261220);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const latency = () => wait(120 + Math.random() * 180);

export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const categories: Category[] = [
  { id: 'ferramentas', name: 'Ferramentas' },
  { id: 'eletrica', name: 'Elétrica' },
  { id: 'hidraulica', name: 'Hidráulica' },
  { id: 'tintas', name: 'Tintas' },
  { id: 'ferragens', name: 'Ferragens' },
  { id: 'iluminacao', name: 'Iluminação' },
  { id: 'casa', name: 'Casa e Construção' },
  { id: 'utilidades', name: 'Utilidades' },
  { id: 'jardim', name: 'Jardim' },
];

// Famílias de produto por categoria, combinadas com medidas e marcas para chegar a milhares de itens.
const families: Record<string, { names: string[]; specs: string[]; brands: string[]; unit: Unit; min: number; max: number }> = {
  ferramentas: { names: ['Martelo unha', 'Chave de fenda', 'Chave Phillips', 'Alicate universal', 'Trena', 'Nível de bolha', 'Serrote', 'Espátula', 'Desempenadeira', 'Colher de pedreiro', 'Broca aço rápido', 'Broca vídea', 'Disco de corte', 'Lixa d\'água', 'Estilete'], specs: ['3mm', '5mm', '8mm', '10mm', '1/4"', '3/8"', '5m', '8m', '12"', '16"', '20cm', '30cm', 'grão 80', 'grão 120', 'grão 220'], brands: ['Tramontina', 'Vonder', 'Stanley', 'Ferjá', 'Starrett', 'Bosch'], unit: 'un', min: 590, max: 18990 },
  eletrica: { names: ['Fio flexível', 'Cabo PP', 'Tomada 2P+T', 'Interruptor simples', 'Disjuntor DIN', 'Fita isolante', 'Plugue macho', 'Extensão', 'Eletroduto corrugado', 'Caixa 4x2', 'Conector Wago', 'Chuveiro elétrico'], specs: ['1,5mm', '2,5mm', '4mm', '6mm', '10A', '20A', '25A', '32A', '3m', '5m', '10m', '127V', '220V', '100m'], brands: ['Sil', 'Pial', 'Tramontina', 'Steck', 'Lorenzetti', 'Margirius', '3M'], unit: 'un', min: 290, max: 29990 },
  hidraulica: { names: ['Tubo soldável', 'Joelho 90°', 'Tê soldável', 'Luva de correr', 'Registro de gaveta', 'Torneira de jardim', 'Fita veda rosca', 'Sifão sanfonado', 'Engate flexível', 'Válvula de pia', 'Caixa d\'água', 'Adesivo PVC'], specs: ['20mm', '25mm', '32mm', '40mm', '50mm', '1/2"', '3/4"', '1"', '30cm', '40cm', '18mm x 10m', '500L', '1000L'], brands: ['Tigre', 'Amanco', 'Krona', 'Docol', 'Fortlev', 'Blukit'], unit: 'un', min: 190, max: 59990 },
  tintas: { names: ['Tinta acrílica fosca', 'Tinta acrílica semibrilho', 'Esmalte sintético', 'Massa corrida', 'Selador acrílico', 'Verniz marítimo', 'Rolo de lã', 'Pincel', 'Bandeja de pintura', 'Fita crepe', 'Textura acrílica', 'Spray'], specs: ['Branco neve', 'Gelo', 'Cinza urbano', 'Areia', 'Preto', 'Azul', '900ml', '3,6L', '18L', '23cm', '2"', '18mm x 50m'], brands: ['Suvinil', 'Coral', 'Sherwin-Williams', 'Lukscolor', 'Atlas', 'Tigre'], unit: 'un', min: 690, max: 49990 },
  ferragens: { names: ['Parafuso sextavado', 'Parafuso chipboard', 'Bucha de nylon', 'Prego com cabeça', 'Dobradiça', 'Fechadura externa', 'Cadeado', 'Arruela lisa', 'Porca sextavada', 'Abraçadeira', 'Corrente', 'Puxador'], specs: ['4x40', '5x50', '6x60', 'S6', 'S8', 'S10', '17x27', '3"', '35mm', '40mm', '1/4"', '5/16"'], brands: ['Ciser', 'Papaiz', 'Pado', 'Fischer', 'Gerdau', 'Belgo'], unit: 'pct', min: 190, max: 15990 },
  iluminacao: { names: ['Lâmpada LED bulbo', 'Lâmpada LED tubular', 'Plafon LED', 'Refletor LED', 'Fita LED', 'Luminária de embutir', 'Arandela', 'Spot direcionável', 'Sensor de presença'], specs: ['9W', '12W', '15W', '18W', '24W', '50W', '3000K', '6500K', '5m', 'bivolt'], brands: ['Philips', 'Avant', 'Taschibra', 'Elgin', 'Ourolux', 'Galaxy'], unit: 'un', min: 490, max: 25990 },
  casa: { names: ['Cimento CP II', 'Argamassa AC-I', 'Argamassa AC-III', 'Rejunte flexível', 'Cal hidratada', 'Areia média', 'Brita 1', 'Bloco de concreto', 'Impermeabilizante', 'Manta asfáltica', 'Piso cerâmico', 'Porcelanato'], specs: ['20kg', '25kg', '50kg', '1kg', '5kg', '18kg', 'm³', '14x19x39', '60x60', '45x45', 'cinza', 'branco'], brands: ['Votorantim', 'Quartzolit', 'Precon', 'Vedacit', 'Eliane', 'Portobello'], unit: 'saco', min: 890, max: 12990 },
  utilidades: { names: ['Escada alumínio', 'Lona plástica', 'Balde de obra', 'Carrinho de mão', 'Luva de proteção', 'Óculos de proteção', 'Máscara PFF2', 'Saco de entulho', 'Vassoura', 'Organizador'], specs: ['5 degraus', '7 degraus', '4x4m', '6x8m', '12L', '60L', 'P', 'M', 'G', '100L'], brands: ['Mor', 'Vonder', '3M', 'Tramontina', 'Plasútil', 'Bettanin'], unit: 'un', min: 390, max: 39990 },
  jardim: { names: ['Mangueira', 'Esguicho', 'Terra vegetal', 'Adubo NPK', 'Vaso plástico', 'Tesoura de poda', 'Regador', 'Semente de grama', 'Cortador de grama', 'Aspersor'], specs: ['15m', '20m', '30m', '5kg', '25kg', '1L', '5L', 'nº 30', 'nº 40', '1kg'], brands: ['Tramontina', 'Tigre', 'Vitaplan', 'Forth', 'Nutriplan', 'Trapp'], unit: 'un', min: 490, max: 89990 },
};

const imgsByCat: Record<string, string[]> = {};
for (const s of seeds) (imgsByCat[s.cat] ??= []).push(s.img);
const anyImgs = seeds.map((s) => s.img);

const now = Date.now();
const iso = (t: number) => new Date(t).toISOString();

function buildCatalog(): Product[] {
  const list: Product[] = seeds.map((s, i) => ({
    id: s.id,
    category_id: s.cat,
    name: s.name,
    brand: null,
    unit: (s.unit as Unit) ?? 'un',
    price_cents: s.price,
    stock_qty: Math.floor(rand() * 80),
    is_active: true,
    sku: String(100000 + i),
    ean: s.ean,
    image_url: s.img,
    updated_at: iso(now - Math.floor(rand() * 40) * 864e5),
  }));
  let n = list.length;
  const TARGET = 12000;
  const cats = Object.keys(families);
  while (n < TARGET) {
    const cat = cats[n % cats.length];
    const f = families[cat];
    const name = `${pick(f.names)} ${pick(f.brands)} ${pick(f.specs)}`;
    const price = Math.round((f.min + rand() ** 2 * (f.max - f.min)) / 10) * 10 - 10;
    const r = rand();
    const imgs = imgsByCat[cat] ?? anyImgs;
    list.push({
      id: `p${n}`,
      category_id: cat,
      name,
      brand: null,
      unit: f.unit,
      price_cents: Math.max(99, price),
      stock_qty: r < 0.06 ? 0 : r < 0.14 ? 1 + Math.floor(rand() * 4) : Math.floor(rand() * 400),
      is_active: rand() > 0.04,
      sku: String(100000 + n),
      ean: `789${String(Math.floor(rand() * 1e10)).padStart(10, '0')}`,
      image_url: rand() < 0.08 ? null : imgs[n % imgs.length],
      updated_at: iso(now - Math.floor(rand() * 90) * 864e5),
    });
    n++;
  }
  return list;
}

const products = buildCatalog();
// Índice de busca pré-calculado: normalizar 12 mil nomes a cada tecla seria desperdício.
const searchIndex = new Map<string, string>();
for (const p of products) searchIndex.set(p.id, normalize(`${p.name} ${p.sku ?? ''} ${p.ean ?? ''}`));
const byId = new Map(products.map((p) => [p.id, p]));

const store: Store = {
  id: 's_okinalar',
  name: 'Center Okinalar Kodama',
  cnpj: '12.345.678/0001-90',
  phone: '(11) 4002-8922',
  street: 'Av. Kodama',
  number: '1200',
  district: 'Vila Mariana',
  city: 'São Paulo',
  state: 'SP',
  cep: '04101-000',
  logo_url: '/demo/loja-logo.webp',
  cover_url: null,
  brand_color: '#6331B7',
  is_open: true,
  delivery_radius_km: 6,
  min_order_cents: 2000,
  delivery_fee_cents: 699,
  free_delivery_over_cents: 15000,
  car_delivery_fee_cents: 1990,
  prep_minutes: 15,
  hours: [1, 2, 3, 4, 5, 6].map((d) => ({ weekday: d, opens_at: d === 6 ? '08:00' : '07:30', closes_at: d === 6 ? '14:00' : '18:00' })),
  rating: 4.7,
  reviews: 312,
};

const me: Me = { id: 'u_lojista', name: 'Marina Kodama', email: 'lojista@example.com', role: 'merchant', has_avatar: false };

// ---------- Pedidos ----------
const firstNames = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Paula', 'Rafael', 'Sandra', 'Tiago', 'Vanessa', 'Wesley'];
const lastNames = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Lima', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento'];
const streets = ['Rua Domingos de Morais', 'Rua Vergueiro', 'Rua Joaquim Távora', 'Rua Sena Madureira', 'Av. Lins de Vasconcelos', 'Rua França Pinto', 'Rua Humberto I'];
const districts = ['Vila Mariana', 'Aclimação', 'Saúde', 'Paraíso', 'Vila Clementino'];

let orderSeq = 4810;
function makeOrder(createdAt: number, status: OrderStatus): Order {
  const nItems = 1 + Math.floor(rand() * 5);
  const items: OrderItem[] = [];
  const used = new Set<string>();
  for (let i = 0; i < nItems; i++) {
    let p = products[Math.floor(rand() * 600)];
    while (used.has(p.id)) p = products[Math.floor(rand() * 600)];
    used.add(p.id);
    items.push({ product_id: p.id, name: p.name, unit: p.unit, unit_price_cents: p.price_cents, qty: 1 + Math.floor(rand() * 4), image_url: p.image_url });
  }
  const subtotal = items.reduce((s, i) => s + i.unit_price_cents * i.qty, 0);
  const fee = subtotal >= (store.free_delivery_over_cents ?? Infinity) ? 0 : store.delivery_fee_cents;
  const pay = pick(['pix_on_delivery', 'cash', 'card_on_delivery'] as const);
  const flow: OrderStatus[] = ['placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered'];
  const events = [];
  const upto = flow.indexOf(status);
  for (let i = 0; i <= Math.max(0, upto); i++) events.push({ status: flow[i], at: iso(createdAt + i * 6 * 60e3) });
  if (status === 'canceled' || status === 'rejected') events.push({ status, at: iso(createdAt + 3 * 60e3) });
  const promised = createdAt + (store.prep_minutes + 20 + Math.floor(rand() * 4) * 5) * 60e3;
  const code = String(++orderSeq);
  return {
    id: `o_${code}`,
    code,
    status,
    customer_name: `${pick(firstNames)} ${pick(lastNames)}`,
    customer_phone: `(11) 9${Math.floor(1000 + rand() * 8999)}-${Math.floor(1000 + rand() * 8999)}`,
    created_at: iso(createdAt),
    promised_at: iso(promised),
    delivered_at: status === 'delivered' ? iso(promised - Math.floor(rand() * 8) * 60e3) : null,
    subtotal_cents: subtotal,
    delivery_fee_cents: fee,
    total_cents: subtotal + fee,
    payment_method: pay,
    change_for_cents: pay === 'cash' && rand() > 0.5 ? Math.ceil((subtotal + fee) / 5000) * 5000 : null,
    substitution_policy: pick(['similar', 'call', 'remove'] as const),
    vehicle: rand() > 0.85 ? 'carro' : 'moto',
    notes: rand() > 0.7 ? pick(['Interfone quebrado, ligar quando chegar.', 'Entregar na portaria.', 'É para uma obra, falar com o mestre Zé.', 'Se não tiver a cor, pode mandar a mais próxima.']) : null,
    address: {
      street: pick(streets),
      number: String(10 + Math.floor(rand() * 2000)),
      complement: rand() > 0.6 ? `Apto ${10 + Math.floor(rand() * 180)}` : null,
      district: pick(districts),
      city: 'São Paulo',
      reference: rand() > 0.7 ? 'Perto da padaria' : null,
      recipient_name: null,
      place_type: rand() > 0.8 ? 'obra' : 'casa',
    },
    items,
    events,
    open_issues: status === 'delivered' && rand() > 0.93 ? 1 : 0,
  };
}

const orders: Order[] = [];
for (let i = 0; i < 160; i++) {
  const t = now - (i * 41 + Math.floor(rand() * 30)) * 60e3 - 50 * 60e3;
  orders.push(makeOrder(t, rand() > 0.06 ? 'delivered' : pick(['canceled', 'rejected'] as const)));
}
// Alguns pedidos em andamento agora.
orders.push(makeOrder(now - 38 * 60e3, 'out_for_delivery'));
orders.push(makeOrder(now - 21 * 60e3, 'preparing'));
orders.push(makeOrder(now - 14 * 60e3, 'preparing'));
orders.push(makeOrder(now - 9 * 60e3, 'accepted'));
orders.push(makeOrder(now - 3 * 60e3, 'placed'));
orders.push(makeOrder(now - 1 * 60e3, 'placed'));
orders.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

const listeners = new Set<(e: LiveEvent) => void>();
let liveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleNewOrder() {
  // Um pedido novo a cada 45 a 90 segundos, para ver o alarme e a lista se movendo.
  liveTimer = setTimeout(() => {
    const o = makeOrder(Date.now(), 'placed');
    orders.unshift(o);
    listeners.forEach((l) => l({ type: 'order_created', order: o }));
    scheduleNewOrder();
  }, 45000 + Math.random() * 45000);
}

const clone = <T,>(v: T): T => structuredClone(v);

const catName = new Map<string, string>();
function filterProducts(q: ProductQuery): Product[] {
  if (!catName.size) for (const c of categories) catName.set(c.id, c.name);
  const terms = q.q ? normalize(q.q).split(/\s+/).filter(Boolean) : [];
  let list = products.filter((p) => {
    if (q.category && p.category_id !== q.category) return false;
    if (q.categories?.length && !q.categories.includes(p.category_id)) return false;
    if (q.price_min != null && p.price_cents < q.price_min) return false;
    if (q.price_max != null && p.price_cents > q.price_max) return false;
    if (q.stock_min != null && p.stock_qty < q.stock_min) return false;
    if (q.stock_max != null && p.stock_qty > q.stock_max) return false;
    if (q.has_image != null && !!p.image_url !== q.has_image) return false;
    if (q.updated_days != null && Date.parse(p.updated_at) < Date.now() - q.updated_days * 864e5) return false;
    switch (q.status) {
      case 'active': if (!p.is_active) return false; break;
      case 'inactive': if (p.is_active) return false; break;
      case 'no_stock': if (p.stock_qty > 0) return false; break;
      case 'low_stock': if (p.stock_qty === 0 || p.stock_qty > 5) return false; break;
    }
    if (terms.length) {
      const hay = searchIndex.get(p.id)!;
      for (const t of terms) if (!hay.includes(t)) return false;
    }
    return true;
  });
  const sort = q.sort ?? 'name';
  const cmp: Record<string, (a: Product, b: Product) => number> = {
    name: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
    category: (a, b) => (catName.get(a.category_id) ?? '').localeCompare(catName.get(b.category_id) ?? '', 'pt-BR') || a.name.localeCompare(b.name, 'pt-BR'),
    price: (a, b) => a.price_cents - b.price_cents,
    stock: (a, b) => a.stock_qty - b.stock_qty,
    active: (a, b) => Number(b.is_active) - Number(a.is_active) || a.name.localeCompare(b.name, 'pt-BR'),
    updated: (a, b) => (a.updated_at < b.updated_at ? 1 : -1),
  };
  const sign = q.dir === 'desc' ? -1 : 1;
  list = list.slice().sort((a, b) => sign * cmp[sort](a, b));
  return list;
}

export const mockApi: Api = {
  mode: 'demo',
  async login(identifier, password) {
    await latency();
    if (!identifier || !password) throw new Error('invalid_credentials');
    return { token: 'demo', expires_at: iso(now + 30 * 864e5) };
  },
  async me() { await latency(); return clone(me); },
  async store() { await latency(); return clone(store); },
  async updateStore(patch) {
    await latency();
    Object.assign(store, patch);
    return clone(store);
  },
  async categories() { return clone(categories); },
  async products(q) {
    await wait(60 + Math.random() * 80);
    const all = filterProducts(q);
    const start = q.cursor ? Number(q.cursor) : 0;
    const limit = q.limit ?? 200;
    const page = all.slice(start, start + limit);
    return { products: clone(page), total: all.length, next_cursor: start + limit < all.length ? String(start + limit) : null } satisfies ProductPage;
  },
  async updateProduct(id, patch) {
    await latency();
    const p = byId.get(id);
    if (!p) throw new Error('product_not_found');
    Object.assign(p, patch, { updated_at: new Date().toISOString() });
    if (patch.name) searchIndex.set(id, normalize(`${p.name} ${p.sku ?? ''} ${p.ean ?? ''}`));
    return clone(p);
  },
  async bulkUpdateProducts(ids, patch) {
    await latency();
    for (const id of ids) { const p = byId.get(id); if (p) Object.assign(p, patch, { updated_at: new Date().toISOString() }); }
    return { updated: ids.length };
  },
  async orders(filter) {
    await latency();
    const active: OrderStatus[] = ['placed', 'accepted', 'preparing', 'out_for_delivery'];
    const list = filter === 'active'
      ? orders.filter((o) => active.includes(o.status))
      : orders.filter((o) => !active.includes(o.status)).slice(0, 100);
    return clone(list);
  },
  async setOrderStatus(id, status) {
    await latency();
    const o = orders.find((x) => x.id === id);
    if (!o) throw new Error('order_not_found');
    o.status = status;
    o.events.push({ status, at: new Date().toISOString() });
    if (status === 'delivered') o.delivered_at = new Date().toISOString();
    const out = clone(o);
    listeners.forEach((l) => l({ type: 'order_updated', order: out }));
    return out;
  },
  async metrics(days) {
    await latency();
    const since = Date.now() - days * 864e5;
    const done = orders.filter((o) => o.status === 'delivered' && Date.parse(o.created_at) >= since);
    const revenue = done.reduce((s, o) => s + o.total_cents, 0);
    const onTime = done.filter((o) => o.delivered_at && o.delivered_at <= o.promised_at).length;
    const dayMap = new Map<string, { orders: number; revenue_cents: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      dayMap.set(d, { orders: 0, revenue_cents: 0 });
    }
    for (const o of done) {
      const d = o.created_at.slice(0, 10);
      const e = dayMap.get(d);
      if (e) { e.orders++; e.revenue_cents += o.total_cents; }
    }
    const qty = new Map<string, number>();
    for (const o of done) for (const it of o.items) qty.set(it.product_id, (qty.get(it.product_id) ?? 0) + it.qty);
    const top = [...qty.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, q]) => {
      const p = byId.get(id)!;
      return { product_id: id, name: p.name, qty: q, image_url: p.image_url };
    });
    return {
      days,
      orders: done.length,
      revenue_cents: revenue,
      avg_ticket_cents: done.length ? Math.round(revenue / done.length) : 0,
      on_time_pct: done.length ? Math.round((onTime / done.length) * 100) : null,
      avg_rating: 4.7,
      reviews: 312,
      issue_pct: done.length ? Math.round((done.filter((o) => o.open_issues).length / done.length) * 1000) / 10 : null,
      repurchase_30d_pct: 38,
      by_day: [...dayMap.entries()].map(([day, v]) => ({ day, ...v })),
      top_products: top,
    } satisfies Metrics;
  },
  subscribe(fn) {
    listeners.add(fn);
    if (!liveTimer) scheduleNewOrder();
    return () => {
      listeners.delete(fn);
      if (!listeners.size && liveTimer) { clearTimeout(liveTimer); liveTimer = null; }
    };
  },
  simulateOrder() {
    const o = makeOrder(Date.now(), 'placed');
    orders.unshift(o);
    listeners.forEach((l) => l({ type: 'order_created', order: o }));
  },
};
