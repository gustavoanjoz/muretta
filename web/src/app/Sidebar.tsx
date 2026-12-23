// Barra lateral do portal, nas referências do Gustavo (Quire e Roster): coluna fixa colada na borda (não
// flutuante), marca no topo, navegação compacta com contagens à direita, pedidos de hoje por etapa, próximas
// entregas, controles da loja e a conta no rodapé. Item selecionado: fundo roxo com ícone amarelo preenchido
// (no escuro, o contrário).
import { BrandLogo } from './Brand';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Avatar } from '@/components/lime/ui/avatar';
import { Button } from '@/components/lime/ui/button';
import { Switch } from '@/components/lime/ui/switch';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { useToast } from '@/components/lime/ui/toast';
import {
  Catalog, ChevronSort, Dashboard, Icon, Orders, Search, Store as StoreIcon, VolumeMute, VolumeUp, type LimeIcon,
} from '@/components/lime/icon';
import { cn } from '@/lib/lime/utils';
import type { OrderStatus } from '@/lib/api/types';
import { navigate, onLinkClick, pageOf, type PageKey } from './lib/router';
import { api, disableSound, enableSound, saveStore, useActiveOrders, useSound, useStoreInfo } from './lib/store';
import { hhmm, int } from './lib/format';

export const NAV: { href: string; page: PageKey; label: string; icon: LimeIcon }[] = [
  { href: '/', page: 'pedidos', label: 'Pedidos', icon: Orders },
  { href: '/resumo', page: 'resumo', label: 'Resumo', icon: Dashboard },
  { href: '/catalogo', page: 'catalogo', label: 'Catálogo', icon: Catalog },
  { href: '/loja', page: 'loja', label: 'Loja', icon: StoreIcon },
];

export const PRELOAD: Record<string, () => Promise<unknown>> = {
  '/': () => import('./pages/Pedidos'),
  '/resumo': () => import('./pages/Resumo'),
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

  const page = pageOf(path);
  return (
    <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-e lg:border-line lg:bg-surface">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-line ps-4 pe-2">
        <a href="/" onClick={onLinkClick} className="flex min-w-0 flex-1 rounded-sm" aria-label="Muretta, início do portal">
          <BrandLogo className="h-5 w-auto" />
        </a>
        <IconButton label="Buscar no catálogo" onClick={() => navigate('/catalogo?busca=1')}>
          <Icon icon={Search} size={16} />
        </IconButton>
        <IconButton
          label={sound === 'on' ? 'Desligar som dos pedidos' : 'Ligar som dos pedidos'}
          pressed={sound === 'on'}
          onClick={() => (sound === 'on' ? disableSound() : enableSound())}
        >
          <Icon icon={sound === 'on' ? VolumeUp : VolumeMute} size={16} />
        </IconButton>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-2.5 py-3">
        <nav aria-label="Principal" className="flex flex-col gap-px">
          {NAV.map((n) => {
            const current = page === n.page;
            return (
              <a
                key={n.href}
                href={n.href}
                onClick={onLinkClick}
                onPointerEnter={() => PRELOAD[n.href]?.()}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'flex h-8 items-center gap-2.5 rounded-control px-2.5 text-[13px] font-medium',
                  current ? 'bg-nav-active text-nav-active-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg',
                )}
              >
                <Icon icon={n.icon} size={18} filled={current} className={current ? 'text-nav-active-icon' : 'text-fg-3'} />
                <span className="flex-1">{n.label}</span>
                {n.page === 'pedidos' && ready && waiting > 0 ? (
                  <span className={cn(
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums',
                    current ? 'bg-nav-active-icon text-nav-active' : 'bg-accent text-on-accent',
                  )}>
                    {waiting}<span className="sr-only"> pedidos novos</span>
                  </span>
                ) : n.page === 'catalogo' && catalog != null ? (
                  <span className={cn('text-xs font-normal tabular-nums', current ? 'opacity-80' : 'text-fg-3')}>{int(catalog)}</span>
                ) : null}
              </a>
            );
          })}
        </nav>

        <section aria-labelledby="sb-hoje" className="flex flex-col gap-2">
          <h2 id="sb-hoje" className="flex items-baseline justify-between px-2.5 text-xs font-medium text-fg-3">
            Pedidos de hoje
            {orders && delivered != null && <span className="tabular-nums">{totalToday}</span>}
          </h2>
          {!orders || delivered == null ? <Skeleton shape="block" className="mx-2.5 h-24" /> : (
            <>
              <div className="mx-2.5 flex h-1.5 gap-0.5" aria-hidden="true">
                {totalToday === 0 ? <span className="flex-1 rounded-full bg-surface-3" /> : (
                  <>
                    {STAGES.map((s, i) => stageCounts[i] > 0 && (
                      <span key={s.id} className={cn('rounded-full', s.dot)} style={{ flexGrow: stageCounts[i] }} />
                    ))}
                    {delivered > 0 && <span className="rounded-full bg-success" style={{ flexGrow: delivered }} />}
                  </>
                )}
              </div>
              <ul className="flex flex-col gap-px">
                {STAGES.map((s, i) => (
                  <li key={s.id}>
                    <a href="/" onClick={onLinkClick} className="flex h-7 items-center gap-2.5 rounded-control px-2.5 text-[13px] text-fg-2 hover:bg-surface-2 hover:text-fg">
                      <span aria-hidden="true" className={cn('size-1.5 rounded-full', s.dot)} />
                      <span className="flex-1">{s.label}</span>
                      <span className="text-xs tabular-nums">{stageCounts[i]}</span>
                    </a>
                  </li>
                ))}
                <li className="flex h-7 items-center gap-2.5 px-2.5 text-[13px] text-fg-2">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                  <span className="flex-1">Entregues</span>
                  <span className="text-xs tabular-nums">{delivered}</span>
                </li>
              </ul>
            </>
          )}
        </section>

        {next.length > 0 && (
          <section aria-labelledby="sb-prox" className="flex flex-col gap-1">
            <h2 id="sb-prox" className="px-2.5 pb-1 text-xs font-medium text-fg-3">Próximas entregas</h2>
            <ul className="flex flex-col gap-px">
              {next.map((o) => (
                <li key={o.id}>
                  <a href={`/?id=${o.id}`} onClick={onLinkClick} className="flex items-center gap-2.5 rounded-control px-2.5 py-1.5 hover:bg-surface-2">
                    <Avatar size="xs" name={o.customer_name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium leading-tight">{o.customer_name}</span>
                      <span className="block truncate text-xs leading-tight text-fg-3">#{o.code} · {o.address.district}</span>
                    </span>
                    <time dateTime={o.promised_at} className="text-xs text-fg-2 tabular-nums">{hhmm(o.promised_at)}</time>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-1 border-t border-line p-2.5">
        <StoreCard />
        <AccountRow />
      </div>
    </aside>
  );
}

/** Botão de ícone compacto (28px) para o topo da barra. */
function IconButton({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="inline-flex size-7 items-center justify-center rounded-control text-fg-2 hover:bg-surface-2 hover:text-fg aria-pressed:text-accent-line"
    >
      {children}
    </button>
  );
}

/** Cartão de controles da loja: abrir e fechar valem na hora, como na referência do "Deep research". */
function StoreCard() {
  const store = useStoreInfo();
  const toast = useToast();
  if (!store) return <Skeleton shape="block" className="h-10" />;
  const toggle = async (open: boolean) => {
    await saveStore({ is_open: open });
    toast.show(open
      ? { title: 'Loja aberta. Os clientes já podem pedir.' }
      : { title: 'Loja fechada. Ela some do app até você abrir.', action: { label: 'Desfazer', onClick: () => saveStore({ is_open: true }) } });
  };
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-1.5 hover:bg-surface-2">
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', store.is_open ? 'bg-success' : 'bg-fg-3')} />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-tight font-medium">{store.is_open ? 'Loja aberta' : 'Loja fechada'}</span>
        <span className="block text-xs leading-tight text-fg-3">{store.is_open ? `Separação em ${store.prep_minutes} min` : 'Não aparece no app'}</span>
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
      className="flex w-full items-center gap-2.5 rounded-control px-2 py-1.5 text-start hover:bg-surface-2"
    >
      <Avatar size="sm" src={store.logo_url ?? undefined} name={store.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] leading-tight font-medium">{store.name}</span>
        <span className="block truncate text-xs leading-tight text-fg-3">Marina Kodama · dona</span>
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
