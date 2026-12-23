import { lazy, Suspense, useEffect, useState } from 'react';
import { LimePortalProvider } from '@/lib/lime/portal';
import { ToastProvider } from '@/components/lime/ui/toast';
import { Button } from '@/components/lime/ui/button';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { ErrorState } from '@/components/lime/ui/error-state';
import { DeliveryTruck, Icon } from '@/components/lime/icon';
import { cn } from '@/lib/lime/utils';
import { isAdmin, isSignup, navigate, onLinkClick, pageOf, useLocation } from './lib/router';
import { NAV, Sidebar } from './Sidebar';
import { boot, shutdown, useActiveOrders, useSound } from './lib/store';

// Cada tela é um pedaço separado do código: abrir o Resumo não baixa a tabela do catálogo.
const Resumo = lazy(() => import('./pages/Resumo'));
const Pedidos = lazy(() => import('./pages/Pedidos'));
const Catalogo = lazy(() => import('./pages/Catalogo'));
const Loja = lazy(() => import('./pages/Loja'));
const Cadastro = lazy(() => import('./cadastro/Cadastro'));
const Equipe = lazy(() => import('./admin/Equipe'));

export function App() {
  const { path } = useLocation();
  return (
    <div className="lime min-h-dvh bg-page text-fg">
      <LimePortalProvider>
        <ToastProvider>
          {isSignup(path) ? <Suspense fallback={<PageSkeleton />}><Cadastro path={path} /></Suspense>
            : isAdmin(path) ? <Suspense fallback={<PageSkeleton />}><Equipe path={path} /></Suspense>
            : <Portal />}
        </ToastProvider>
      </LimePortalProvider>
    </div>
  );
}

function Portal() {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const load = () => {
    setState('loading');
    boot().then(() => setState('ready'), () => setState('error'));
  };
  useEffect(() => { load(); return shutdown; }, []);
  if (state !== 'error') return <Shell ready={state === 'ready'} />;
  return (
    <main className="mx-auto w-full max-w-md px-4 pt-16">
      <ErrorState title="Não foi possível abrir o portal" description="Confira a internet e tente de novo." onRetry={load} />
    </main>
  );
}

function Shell({ ready }: { ready: boolean }) {
  const { path } = useLocation();
  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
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
  const page = pageOf(path);
  if (page === 'resumo') return <Resumo />;
  if (page === 'catalogo') return <Catalogo />;
  if (page === 'loja') return <Loja />;
  return <Pedidos />;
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

function useWaiting() {
  const orders = useActiveOrders();
  return orders?.filter((o) => o.status === 'placed').length ?? 0;
}

function BottomNav({ path }: { path: string }) {
  const waiting = useWaiting();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:hidden">
      {NAV.map((n) => {
        const current = pageOf(path) === n.page;
        return (
          <a
            key={n.href}
            href={n.href}
            onClick={onLinkClick}
            aria-current={current ? 'page' : undefined}
            className={cn('relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium', current ? 'text-fg' : 'text-fg-3')}
          >
            <Icon icon={n.icon} size={20} filled={current} className={current ? 'text-accent-line' : undefined} />
            {n.label}
            {n.page === 'pedidos' && waiting > 0 && (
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
  if (pageOf(path) === 'pedidos' || !waiting) return null;
  return (
    <div role="status" className="flex items-center gap-3 border-b border-line bg-accent-wash px-4 py-2 sm:px-6 lg:px-8">
      <Icon icon={DeliveryTruck} size={20} className="text-accent-line" />
      <p className="flex-1 text-sm font-medium">
        {waiting === 1 ? '1 pedido novo esperando você aceitar' : `${waiting} pedidos novos esperando você aceitar`}
        {sound === 'blocked' && <span className="font-normal text-fg-2"> · clique em qualquer lugar para ligar o som</span>}
      </p>
      <Button variant="primary" size="sm" onClick={() => navigate('/')}>Ver pedidos</Button>
    </div>
  );
}
