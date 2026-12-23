// Estado compartilhado do portal, fora do React: loja, pedidos em andamento e o alarme.
// Cada tela assina só o pedaço que usa (useSyncExternalStore), então um pedido novo não
// redesenha o catálogo, e o relógio de "há 4 min" bate uma vez por minuto para o app todo.
import { useSyncExternalStore } from 'react';
import { getApi, type Api } from '@/lib/api/client';
import type { Order, OrderStatus, Store } from '@/lib/api/types';

function createStore<T>(initial: T) {
  let value = initial;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) { value = next; subs.forEach((f) => f()); },
    sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
const useStore = <T,>(s: ReturnType<typeof createStore<T>>) => useSyncExternalStore(s.sub, s.get);

export let api: Api;

// ---------- Relógio ----------
const clock = createStore(Date.now());
setInterval(() => clock.set(Date.now()), 30_000);
export const useNow = () => useStore(clock);

// ---------- Loja ----------
const storeState = createStore<Store | null>(null);
export const useStoreInfo = () => useStore(storeState);
export async function saveStore(patch: Partial<Store>) {
  const s = await api.updateStore(patch);
  storeState.set(s);
  return s;
}

// ---------- Pedidos em andamento ----------
export const ACTIVE: OrderStatus[] = ['placed', 'accepted', 'preparing', 'out_for_delivery'];
const ordersState = createStore<Order[] | null>(null);
export const useActiveOrders = () => useStore(ordersState);

function upsert(o: Order) {
  const list = ordersState.get() ?? [];
  const rest = list.filter((x) => x.id !== o.id);
  ordersState.set(ACTIVE.includes(o.status) ? [o, ...rest].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)) : rest);
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  const o = await api.setOrderStatus(id, status);
  upsert(o);
  return o;
}

// ---------- Alarme de pedido novo ----------
// Som gerado na hora (Web Audio): nenhum arquivo para baixar. Toca a cada 5 s enquanto
// houver pedido esperando aceite, e para sozinho quando todos forem aceitos ou recusados.
const soundState = createStore<'off' | 'on' | 'blocked'>(localStorage.getItem('zr_som') === 'off' ? 'off' : 'blocked');
export const useSound = () => useStore(soundState);
let ctx: AudioContext | null = null;

function beep() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  for (const [i, f] of [880, 1175, 880].entries()) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    o.type = 'triangle';
    g.gain.setValueAtTime(0.0001, t + i * 0.18);
    g.gain.exponentialRampToValueAtTime(0.35, t + i * 0.18 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 0.16);
    o.connect(g).connect(ctx.destination);
    o.start(t + i * 0.18);
    o.stop(t + i * 0.18 + 0.17);
  }
}

/** O navegador só libera som depois de um clique: este é o clique. */
export async function enableSound() {
  ctx ??= new AudioContext();
  await ctx.resume();
  localStorage.setItem('zr_som', 'on');
  soundState.set('on');
  beep();
}
export function disableSound() {
  localStorage.setItem('zr_som', 'off');
  soundState.set('off');
}

let alarmTimer: ReturnType<typeof setInterval> | null = null;
const baseTitle = document.title;
function updateAlarm() {
  const waiting = (ordersState.get() ?? []).filter((o) => o.status === 'placed').length;
  document.title = waiting ? `(${waiting}) Pedido novo · ${baseTitle}` : baseTitle;
  if (waiting && !alarmTimer) {
    if (soundState.get() === 'on') beep();
    alarmTimer = setInterval(() => soundState.get() === 'on' && beep(), 5000);
  } else if (!waiting && alarmTimer) {
    clearInterval(alarmTimer);
    alarmTimer = null;
  }
}
ordersState.sub(updateAlarm);

// Um clique qualquer na página destrava o som, se a pessoa não o desligou de propósito.
window.addEventListener('pointerdown', () => {
  if (soundState.get() === 'blocked') enableSound().catch(() => {});
}, { once: true });

// ---------- Início ----------
let stopLive: (() => void) | null = null;
let session = 0;

export async function boot() {
  const mine = ++session;
  api = await getApi();
  const [s, orders] = await Promise.all([api.store(), api.orders('active')]);
  if (mine !== session) return; // saiu do portal antes de carregar
  storeState.set(s);
  ordersState.set(orders);
  stopLive?.();
  stopLive = api.subscribe((e) => {
    const isNew = e.type === 'order_created';
    upsert(e.order);
    if (isNew && soundState.get() === 'on') beep();
  });
}

/** Ao sair do portal (cadastro de loja nova): para os pedidos ao vivo e cala o alarme. */
export function shutdown() {
  session++;
  stopLive?.();
  stopLive = null;
  ordersState.set(null);
}
