// Barra lateral do portal, nas referências do Gustavo (Quire e Roster): painel claro solto da borda,
// marca grande no topo, navegação com contagens à direita, um bloco do momento (pedidos de hoje por
// etapa), as próximas entregas, os controles da loja num cartão e a conta no rodapé.
import { lazy, Suspense, useEffect, useState } from 'react';
import { Avatar } from '@/components/lime/ui/avatar';
import { Button } from '@/components/lime/ui/button';
import { Switch } from '@/components/lime/ui/switch';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { useToast } from '@/components/lime/ui/toast';
import {
  Catalog, ChevronSort, Dashboard, DeliveryTruck, Icon, Search, Store as StoreIcon, VolumeMute, VolumeUp, type LimeIcon,
} from '@/components/lime/icon';
import { cn } from '@/lib/lime/utils';
import type { OrderStatus } from '@/lib/api/types';
import { navigate, onLinkClick } from './lib/router';
import { api, disableSound, enableSound, saveStore, useActiveOrders, useSound, useStoreInfo } from './lib/store';
import { hhmm, int } from './lib/format';

export const NAV: { href: string; label: string; icon: LimeIcon }[] = [
  { href: '/', label: 'Resumo', icon: Dashboard },
  { href: '/pedidos', label: 'Pedidos', icon: DeliveryTruck },
  { href: '/catalogo', label: 'Catálogo', icon: Catalog },
  { href: '/loja', label: 'Loja', icon: StoreIcon },
];

export const PRELOAD: Record<string, () => Promise<unknown>> = {
  '/': () => import('./pages/Resumo'),
  '/pedidos': () => import('./pages/Pedidos'),
  '/catalogo': () => import('./pages/Catalogo'),
  '/loja': () => import('./pages/Loja'),
};

// Etapas do dia, do mais urgente ao concluído. A cor do ponto escurece com a urgência; verde é só o entregue.
const STAGES: { id: string; label: string; statuses: OrderStatus[]; dot: string }[] = [
  { id: 'novos', label: 'Novos', statuses: ['placed'], dot: 'bg-fg' },
  { id: 'separacao', label: 'Em separação', statuses: ['accepted', 'preparing'], dot: 'bg-accent-line' },
  { id: 'entrega', label: 'Em entrega', statuses: ['out_for_delivery'], dot: 'bg-fg-3' },
];

function useCounts(ready: boolean) {
  const orders = useActiveOrders();
  const [catalog, setCatalog] = useState<number | null>(null);
  const [delivered, setDelivered] = useState<number | null>(null);
  const activeCount = orders?.length ?? 0;
  useEffect(() => { if (ready) api.products({ limit: 1 }).then((r) => setCatalog(r.total)); }, [ready]);
  // Recalcula as entregas do dia quando um pedido sai da lista de ativos.
  useEffect(() => { if (ready) api.metrics(1).then((m) => setDelivered(m.orders)); }, [ready, activeCount]);
  return { orders, catalog, delivered };
}

export function Sidebar({ path, ready }: { path: string; ready: boolean }) {
  const { orders, catalog, delivered } = useCounts(ready);
  const sound = useSound();
  const waiting = orders?.filter((o) => o.status === 'placed').length ?? 0;
  const stageCounts = STAGES.map((s) => orders?.filter((o) => s.statuses.includes(o.status)).length ?? 0);
  const totalToday = stageCounts.reduce((a, b) => a + b, 0) + (delivered ?? 0);
  const next = (orders ?? []).filter((o) => o.status !== 'placed').slice().sort((a, b) => (a.promised_at < b.promised_at ? -1 : 1)).slice(0, 3);

  return (
    <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:p-3 lg:pe-0">
      <div className="flex h-full flex-col gap-6 overflow-y-auto overscroll-contain rounded-sheet border border-line bg-surface px-4 pt-5 pb-4">
        <div className="flex items-center gap-2 ps-2">
          <a href="/" onClick={onLinkClick} className="flex min-w-0 flex-1 items-baseline gap-2 rounded-sm" aria-label="Zé Reboco, início do portal">
            <span translate="no" className="font-brand text-2xl leading-tight font-semibold text-accent-line">ZB</span>
            <span translate="no" className="truncate text-lg leading-tight font-semibold">Zé Reboco</span>
          </a>
          <Button variant="ghost" size="icon-sm" aria-label="Buscar no catálogo" onClick={() => navigate('/catalogo?busca=1')}>
            <Icon icon={Search} size={16} />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={sound === 'on' ? 'Desligar som dos pedidos' : 'Ligar som dos pedidos'}
            aria-pressed={sound === 'on'}
            onClick={() => (sound === 'on' ? disableSound() : enableSound())}
          >
            <Icon icon={sound === 'on' ? VolumeUp : VolumeMute} size={16} />
          </Button>
        </div>

        <nav aria-label="Principal" className="flex flex-col gap-0.5">
          {NAV.map((n) => {
            const current = path === n.href;
            const count = n.href === '/pedidos' ? waiting : n.href === '/catalogo' ? catalog : null;
            return (
              <a
                key={n.href}
                href={n.href}
                onClick={onLinkClick}
                onPointerEnter={() => PRELOAD[n.href]?.()}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium',
                  current ? 'bg-surface-3 text-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg',
                )}
              >
                <Icon icon={n.icon} size={20} className={current ? 'text-fg' : 'text-fg-3'} />
                <span className="flex-1">{n.label}</span>
                {n.href === '/pedidos' && ready && waiting > 0 ? (
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-ink px-1.5 text-xs font-semibold text-fg-inverse tabular-nums">
                    {waiting}<span className="sr-only"> pedidos novos</span>
                  </span>
                ) : count != null && n.href === '/catalogo' ? (
                  <span className="text-sm font-normal text-fg-3 tabular-nums">{int(count)}</span>
                ) : null}
              </a>
            );
          })}
        </nav>

        <section aria-labelledby="sb-hoje" className="flex flex-col gap-3 border-t border-line pt-5">
          <h2 id="sb-hoje" className="px-2 text-sm font-semibold">Pedidos de hoje</h2>
          {!orders || delivered == null ? <Skeleton shape="block" className="h-28" /> : (
            <>
              <div className="mx-2 flex h-2 gap-0.5" aria-hidden="true">
                {totalToday === 0 ? <span className="flex-1 rounded-full bg-surface-3" /> : (
                  <>
                    {STAGES.map((s, i) => stageCounts[i] > 0 && (
                      <span key={s.id} className={cn('rounded-full', s.dot)} style={{ flexGrow: stageCounts[i] }} />
                    ))}
                    {delivered > 0 && <span className="rounded-full bg-success" style={{ flexGrow: delivered }} />}
                  </>
                )}
              </div>
              <ul className="flex flex-col">
                {STAGES.map((s, i) => (
                  <li key={s.id}>
                    <a href="/pedidos" onClick={onLinkClick} className="flex h-9 items-center gap-3 rounded-md px-2 text-sm text-fg-2 hover:bg-surface-2 hover:text-fg">
                      <span aria-hidden="true" className={cn('size-2 rounded-full', s.dot)} />
                      <span className="flex-1">{s.label}</span>
                      <span className="tabular-nums">{stageCounts[i]}</span>
                    </a>
                  </li>
                ))}
                <li className="flex h-9 items-center gap-3 px-2 text-sm text-fg-2">
                  <span aria-hidden="true" className="size-2 rounded-full bg-success" />
                  <span className="flex-1">Entregues</span>
                  <span className="tabular-nums">{delivered}</span>
                </li>
              </ul>
            </>
          )}
        </section>

        {next.length > 0 && (
          <section aria-labelledby="sb-prox" className="flex flex-col gap-2">
            <h2 id="sb-prox" className="px-2 text-sm font-semibold">Próximas entregas</h2>
            <ul className="flex flex-col">
              {next.map((o) => (
                <li key={o.id}>
                  <a href={`/pedidos?id=${o.id}`} onClick={onLinkClick} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-surface-2">
                    <Avatar size="sm" name={o.customer_name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{o.customer_name}</span>
                      <span className="block truncate text-xs text-fg-3">#{o.code} · {o.address.district}</span>
                    </span>
                    <time dateTime={o.promised_at} className="text-sm text-fg-2 tabular-nums">{hhmm(o.promised_at)}</time>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-auto flex flex-col gap-3">
          <StoreCard />
          <AccountRow />
        </div>
      </div>
    </aside>
  );
}

/** Cartão de controles da loja: abrir e fechar valem na hora, como na referência do "Deep research". */
function StoreCard() {
  const store = useStoreInfo();
  const toast = useToast();
  if (!store) return <Skeleton shape="block" className="h-16" />;
  const toggle = async (open: boolean) => {
    await saveStore({ is_open: open });
    toast.show(open
      ? { title: 'Loja aberta. Os clientes já podem pedir.' }
      : { title: 'Loja fechada. Ela some do app até você abrir.', action: { label: 'Desfazer', onClick: () => saveStore({ is_open: true }) } });
  };
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-panel border border-line bg-page px-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{store.is_open ? 'Loja aberta' : 'Loja fechada'}</span>
        <span className="block text-xs text-fg-3">{store.is_open ? `Separação em ${store.prep_minutes} min` : 'Não aparece no app'}</span>
      </span>
      <Switch checked={store.is_open} onCheckedChange={toggle} />
    </label>
  );
}

/** Conta e loja no rodapé. O menu (tema, dados da loja) só é baixado quando o mouse chega perto:
 * a biblioteca de menus pesa e não precisa atrasar a abertura do portal. */
const AccountMenu = lazy(() => import('./AccountMenu'));

function AccountRow() {
  const store = useStoreInfo();
  const [wanted, setWanted] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  // Baixa o menu quando o navegador fica ocioso, depois que o portal já abriu.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500));
    idle(() => setWanted(true));
  }, []);
  if (!store) return null;
  const trigger = (
    <button
      type="button"
      onClick={() => { setWanted(true); setOpenNow(true); }}
      className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-start hover:bg-surface-2"
    >
      <Avatar size="md" src={store.logo_url ?? undefined} name={store.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{store.name}</span>
        <span className="block truncate text-xs text-fg-3">Marina Kodama · dona</span>
      </span>
      <Icon icon={ChevronSort} size={16} className="text-fg-3" />
    </button>
  );
  if (!wanted) return trigger;
  return (
    <Suspense fallback={trigger}>
      <AccountMenu trigger={trigger} defaultOpen={openNow} />
    </Suspense>
  );
}
