import { lazy, Suspense, useEffect, useState } from 'react';
import { LimePortalProvider } from '@/lib/lime/portal';
import { ToastProvider, useToast } from '@/components/lime/ui/toast';
import { Avatar } from '@/components/lime/ui/avatar';
import { Badge } from '@/components/lime/ui/badge';
import { Button } from '@/components/lime/ui/button';
import { Switch } from '@/components/lime/ui/switch';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { ErrorState } from '@/components/lime/ui/error-state';
import {
  Asleep, Catalog, Contrast, Dashboard, DeliveryTruck, Icon, Light, Store as StoreIcon, VolumeMute, VolumeUp,
  type LimeIcon,
} from '@/components/lime/icon';
import { cn } from '@/lib/lime/utils';
import { navigate, onLinkClick, useLocation } from './lib/router';
import { boot, disableSound, enableSound, saveStore, useActiveOrders, useSound, useStoreInfo } from './lib/store';
import { setTheme, useTheme } from './lib/theme';

// Cada tela é um pedaço separado do código: abrir o Resumo não baixa a tabela do catálogo.
const Resumo = lazy(() => import('./pages/Resumo'));
const Pedidos = lazy(() => import('./pages/Pedidos'));
const Catalogo = lazy(() => import('./pages/Catalogo'));
const Loja = lazy(() => import('./pages/Loja'));

const NAV: { href: string; label: string; icon: LimeIcon }[] = [
  { href: '/', label: 'Resumo', icon: Dashboard },
  { href: '/pedidos', label: 'Pedidos', icon: DeliveryTruck },
  { href: '/catalogo', label: 'Catálogo', icon: Catalog },
  { href: '/loja', label: 'Loja', icon: StoreIcon },
];

// Baixa a tela seguinte quando o mouse passa no link: o clique abre sem esperar a rede.
const PRELOAD: Record<string, () => Promise<unknown>> = {
  '/': () => import('./pages/Resumo'),
  '/pedidos': () => import('./pages/Pedidos'),
  '/catalogo': () => import('./pages/Catalogo'),
  '/loja': () => import('./pages/Loja'),
};

export function App() {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const load = () => {
    setState('loading');
    boot().then(() => setState('ready'), () => setState('error'));
  };
  useEffect(load, []);

  return (
    <div className="lime min-h-dvh bg-page text-fg">
      <LimePortalProvider>
        <ToastProvider>
          {state === 'error' ? (
            <main className="mx-auto w-full max-w-md px-4 pt-16">
              <ErrorState title="Não foi possível abrir o portal" description="Confira a internet e tente de novo." onRetry={load} />
            </main>
          ) : (
            <Shell ready={state === 'ready'} />
          )}
        </ToastProvider>
      </LimePortalProvider>
    </div>
  );
}

function Shell({ ready }: { ready: boolean }) {
  const { path } = useLocation();
  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <Sidebar path={path} ready={ready} />
      <div className="flex min-h-dvh min-w-0 flex-col pb-20 lg:pb-0">
        {ready && <NewOrderStrip path={path} />}
        <Suspense fallback={<PageSkeleton />}>
          {!ready ? <PageSkeleton /> : <Page path={path} />}
        </Suspense>
      </div>
      <BottomNav path={path} />
    </div>
  );
}

function Page({ path }: { path: string }) {
  if (path === '/pedidos') return <Pedidos />;
  if (path === '/catalogo') return <Catalogo />;
  if (path === '/loja') return <Loja />;
  return <Resumo />;
}

function PageSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pt-6 sm:px-6 lg:px-8" aria-busy="true" aria-label="Carregando">
      <Skeleton shape="text" className="h-7 w-48" />
      <Skeleton shape="block" className="h-32" />
      <Skeleton shape="block" className="h-64" />
    </main>
  );
}

function NavLink({ href, label, icon, current, count }: { href: string; label: string; icon: LimeIcon; current: boolean; count?: number }) {
  return (
    <a
      href={href}
      onClick={onLinkClick}
      onPointerEnter={() => PRELOAD[href]?.()}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium',
        current ? 'bg-accent-wash text-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg',
      )}
    >
      <Icon icon={icon} size={20} className={current ? 'text-accent-line' : 'text-fg-3'} />
      <span className="flex-1">{label}</span>
      {!!count && <Badge variant="accent" className="tabular-nums" aria-label={`${count} pedidos novos`}>{count}</Badge>}
    </a>
  );
}

function useWaiting() {
  const orders = useActiveOrders();
  return orders?.filter((o) => o.status === 'placed').length ?? 0;
}

function Sidebar({ path, ready }: { path: string; ready: boolean }) {
  const store = useStoreInfo();
  const waiting = useWaiting();
  const toast = useToast();
  const sound = useSound();
  const theme = useTheme();

  const toggleOpen = async (open: boolean) => {
    await saveStore({ is_open: open });
    toast.show(open
      ? { title: 'Loja aberta. Os clientes já podem pedir.' }
      : { title: 'Loja fechada. Ela some do app até você abrir.', action: { label: 'Desfazer', onClick: () => saveStore({ is_open: true }) } });
  };

  const nextTheme = { system: 'light', light: 'dark', dark: 'system' } as const;
  const themeLabel = { system: 'Tema automático', light: 'Tema claro', dark: 'Tema escuro' }[theme];
  const themeIcon = { system: Contrast, light: Light, dark: Asleep }[theme];

  return (
    <aside className="hidden border-e border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-6 lg:p-4">
      <a href="/" onClick={onLinkClick} className="flex items-center gap-2 px-2 pt-1" aria-label="Zé Reboco, portal da loja">
        <span className="font-brand text-xl font-semibold text-accent-line">ZB</span>
        <span className="text-sm font-medium text-fg-2">Portal da loja</span>
      </a>

      <div className="flex items-center gap-3 rounded-panel bg-page p-3">
        {store ? <Avatar size="md" src={store.logo_url ?? undefined} name={store.name} /> : <Skeleton shape="circle" />}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm leading-snug font-medium">{store?.name ?? 'Carregando'}</p>
          <p className={cn('text-xs', store?.is_open ? 'text-success-text' : 'text-fg-3')}>
            {store ? (store.is_open ? 'Aberta agora' : 'Fechada') : ' '}
          </p>
        </div>
        {store && <Switch checked={store.is_open} onCheckedChange={toggleOpen} aria-label="Loja aberta" />}
      </div>

      <nav aria-label="Principal" className="flex flex-col gap-1">
        {NAV.map((n) => (
          <NavLink key={n.href} {...n} current={path === n.href} count={n.href === '/pedidos' && ready ? waiting : 0} />
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1">
        <Button
          variant="ghost"
          className="justify-start gap-3 px-3 font-medium text-fg-2"
          onClick={() => (sound === 'on' ? disableSound() : enableSound())}
        >
          <Icon icon={sound === 'on' ? VolumeUp : VolumeMute} size={20} className="text-fg-3" />
          {sound === 'on' ? 'Som dos pedidos ligado' : 'Ligar som dos pedidos'}
        </Button>
        <Button variant="ghost" className="justify-start gap-3 px-3 font-medium text-fg-2" onClick={() => setTheme(nextTheme[theme])}>
          <Icon icon={themeIcon} size={20} className="text-fg-3" />
          {themeLabel}
        </Button>
        <p className="px-3 pt-2 text-xs text-fg-3">Dados de demonstração</p>
      </div>
    </aside>
  );
}

function BottomNav({ path }: { path: string }) {
  const waiting = useWaiting();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:hidden">
      {NAV.map((n) => {
        const current = path === n.href;
        return (
          <a
            key={n.href}
            href={n.href}
            onClick={onLinkClick}
            aria-current={current ? 'page' : undefined}
            className={cn('relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium', current ? 'text-fg' : 'text-fg-3')}
          >
            <Icon icon={n.icon} size={20} className={current ? 'text-accent-line' : undefined} />
            {n.label}
            {n.href === '/pedidos' && waiting > 0 && (
              <span className="absolute top-1.5 left-1/2 ms-2 rounded-control bg-accent px-1.5 text-xs leading-snug text-on-accent tabular-nums">{waiting}</span>
            )}
          </a>
        );
      })}
    </nav>
  );
}

/** Faixa que aparece em qualquer tela quando chega pedido, para ninguém perder um pedido no catálogo. */
function NewOrderStrip({ path }: { path: string }) {
  const waiting = useWaiting();
  const sound = useSound();
  if (path === '/pedidos' || !waiting) return null;
  return (
    <div role="status" className="flex items-center gap-3 border-b border-line bg-accent-wash px-4 py-2 sm:px-6 lg:px-8">
      <Icon icon={DeliveryTruck} size={20} className="text-accent-line" />
      <p className="flex-1 text-sm font-medium">
        {waiting === 1 ? '1 pedido novo esperando você aceitar' : `${waiting} pedidos novos esperando você aceitar`}
        {sound === 'blocked' && <span className="font-normal text-fg-2"> · clique em qualquer lugar para ligar o som</span>}
      </p>
      <Button variant="solid" size="sm" onClick={() => navigate('/pedidos')}>Ver pedidos</Button>
    </div>
  );
}
