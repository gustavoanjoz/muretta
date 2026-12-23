// Área da equipe da Muretta. Por enquanto só a fila de cadastros de loja.
import { useCallback, useEffect, useState } from 'react';
import { getAdminApi, type AdminApi, type ApplicationRow } from '@/lib/api/admin';
import type { ApplicationStatus } from '@/lib/api/applications';
import { Button } from '@/components/lime/ui/button';
import { Empty, EmptyDescription, EmptyTitle } from '@/components/lime/ui/empty';
import { ErrorState } from '@/components/lime/ui/error-state';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/lime/ui/tabs';
import { ChevronRight, Icon } from '@/components/lime/icon';
import { TopBar } from '../TopBar';
import { navigate, onLinkClick, useLocation } from '../lib/router';
import { waiting } from './tempo';
import { Ficha } from './Ficha';

const TABS: { id: string; label: string; statuses: ApplicationStatus[]; empty: [string, string] }[] = [
  { id: 'analisar', label: 'Para analisar', statuses: ['in_review'], empty: ['Nenhum cadastro para analisar', 'Quando uma loja enviar o cadastro, ela aparece aqui.'] },
  { id: 'loja', label: 'Com a loja', statuses: ['changes_requested'], empty: ['Nenhum ajuste pendente', 'Aqui ficam as lojas que precisam corrigir algo antes da aprovação.'] },
  { id: 'decididos', label: 'Decididos', statuses: ['approved', 'rejected'], empty: ['Nada decidido ainda', 'Lojas aprovadas e recusadas ficam guardadas aqui.'] },
];

export default function Equipe({ path }: { path: string }) {
  const [api, setApi] = useState<AdminApi | null>(null);
  useEffect(() => {
    getAdminApi().then(setApi);
    const before = document.title;
    document.title = 'Cadastros de loja · Equipe Muretta';
    document.documentElement.style.scrollPaddingBottom = '6rem';
    return () => {
      document.title = before;
      document.documentElement.style.scrollPaddingBottom = '';
    };
  }, []);
  const id = path.match(/^\/admin\/cadastros\/([^/]+)$/)?.[1];

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar home="/admin" homeLabel="Muretta, área da equipe" area="Equipe" />
      {!api ? <Loading /> : id ? <Ficha key={id} api={api} id={decodeURIComponent(id)} /> : <Queue api={api} />}
    </div>
  );
}

const Loading = () => <main aria-busy="true" aria-label="Carregando" className="mx-auto w-full max-w-3xl px-4 pt-8 sm:px-6"><Skeleton shape="block" className="h-64" /></main>;

function Queue({ api }: { api: AdminApi }) {
  const { params } = useLocation();
  const [rows, setRows] = useState<ApplicationRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    api.list().then(setRows, () => setFailed(true));
  }, [api]);
  useEffect(load, [load]);

  if (failed) return <main className="mx-auto w-full max-w-md px-4 pt-16"><ErrorState title="Não foi possível abrir a fila" description="Confira a internet e tente de novo." onRetry={load} /></main>;
  if (!rows) return <Loading />;

  const tab = TABS.find((t) => t.id === params.get('ver')) ?? TABS[0];
  const of = (t: (typeof TABS)[number]) => rows.filter((r) => t.statuses.includes(r.status));
  // Quem espera há mais tempo vem primeiro; nos decididos, o mais novo primeiro.
  const list = of(tab).sort((a, b) => (a.submitted_at < b.submitted_at ? -1 : 1) * (tab.id === 'decididos' ? -1 : 1));

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:pt-10">
      <h1 className="font-brand text-2xl leading-tight font-bold">Cadastros de loja</h1>
      <Tabs value={tab.id} onValueChange={(v) => navigate(v === 'analisar' ? '/admin' : `/admin?ver=${v}`, true)}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}{t.id !== 'decididos' && of(t).length > 0 && <span className="ms-1.5 text-fg-3 tabular-nums">{of(t).length}</span>}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {list.length === 0 ? (
        <Empty><EmptyTitle>{tab.empty[0]}</EmptyTitle><EmptyDescription>{tab.empty[1]}</EmptyDescription></Empty>
      ) : (
        <ul className="-mt-2 flex flex-col divide-y divide-line">
          {list.map((r) => (
            <li key={r.id}>
              <a href={`/admin/cadastros/${r.id}`} onClick={onLinkClick} className="-mx-2 flex items-center gap-4 rounded-panel px-2 py-3 hover:bg-surface">
                <img src={r.logo} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-panel object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-medium">{r.store_name}</span>
                  <span className="block truncate text-sm text-fg-2">{r.city} ({r.state})</span>
                </span>
                <span className="shrink-0 text-end text-sm">
                  <span className="block tabular-nums">{tab.id === 'decididos' ? (r.status === 'approved' ? 'Aprovada' : 'Recusada') : waiting(r.submitted_at)}</span>
                  {tab.id === 'analisar' && !!r.last_requests?.length && <span className="block text-fg-2">Corrigido</span>}
                </span>
                <Icon icon={ChevronRight} size={16} className="shrink-0 text-fg-3" />
              </a>
            </li>
          ))}
        </ul>
      )}

      {api.reset && (
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-sm text-fg-2">
          <p className="min-w-0 flex-1 basis-64 text-pretty">Demonstração: as lojas são inventadas. Um cadastro enviado em <a href="/cadastro" onClick={onLinkClick} className="font-medium text-fg underline underline-offset-2">/cadastro</a> neste navegador também entra na fila.</p>
          <Button variant="outline" size="sm" onClick={() => { api.reset!(); load(); }}>Restaurar exemplos</Button>
        </div>
      )}
    </main>
  );
}
