import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { Order, OrderStatus } from '@/lib/api/types';
import { Button } from '@/components/lime/ui/button';
import { Badge } from '@/components/lime/ui/badge';
import { Card } from '@/components/lime/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/lime/ui/tabs';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/lime/ui/sheet';
import {
  AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/lime/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/lime/ui/table';
import { Status } from '@/components/lime/ui/status';
import { Empty, EmptyDescription, EmptyTitle } from '@/components/lime/ui/empty';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { Separator } from '@/components/lime/ui/separator';
import { useToast } from '@/components/lime/ui/toast';
import { Icon, Launch, Location, Map as MapIcon, Phone, Search, VolumeMute } from '@/components/lime/icon';
import { Input } from '@/components/lime/ui/input';
import { Chip } from '@/components/lime/ui/chip';
import { Segmented, SegmentedItem } from '@/components/lime/ui/segmented';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/lime/ui/select';
import { api, enableSound, setOrderStatus, useActiveOrders, useNow, useSound } from '../lib/store';
import { brl, hhmm, mapsUrl, minutesLeft, PAYMENT_LABEL, shortDate, since, STATUS_LABEL, SUBSTITUTION_LABEL, UNIT_LABEL } from '../lib/format';
import { navigate, useLocation } from '../lib/router';
import { ariaSort, ProductThumb, SortButton, type SortState } from '../ui';

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string; done: string }>> = {
  placed: { to: 'accepted', label: 'Aceitar pedido', done: 'Pedido aceito. O cliente já foi avisado.' },
  accepted: { to: 'preparing', label: 'Começar separação', done: 'Separação começou.' },
  preparing: { to: 'out_for_delivery', label: 'Saiu para entrega', done: 'Pedido saiu para entrega.' },
  out_for_delivery: { to: 'delivered', label: 'Confirmar entrega', done: 'Entrega confirmada.' },
};

const COLUMNS: { id: string; title: string; empty: string; statuses: OrderStatus[] }[] = [
  { id: 'novos', title: 'Novos', empty: 'Nenhum pedido esperando aceite.', statuses: ['placed'] },
  { id: 'separacao', title: 'Em separação', empty: 'Nada sendo separado agora.', statuses: ['accepted', 'preparing'] },
  { id: 'entrega', title: 'Em entrega', empty: 'Nenhum pedido na rua.', statuses: ['out_for_delivery'] },
];

const statusDot = (s: OrderStatus) =>
  s === 'delivered' ? 'done' : s === 'canceled' || s === 'rejected' ? 'failed' : s === 'placed' ? 'queued' : 'running';

export default function Pedidos() {
  const orders = useActiveOrders();
  const { params } = useLocation();
  const openId = params.get('id');
  const sound = useSound();
  const [tab, setTab] = useState('andamento');

  // Guarda o último pedido aberto para o painel não ficar vazio enquanto fecha.
  const [shown, setShown] = useState<Order | null>(null);
  const current = (openId && orders?.find((o) => o.id === openId)) || null;
  useEffect(() => { if (current) setShown(current); }, [current]);

  const open = (id: string | null) => navigate(id ? `/?id=${id}` : '/', true);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-6 pb-10 sm:px-6 lg:px-8 lg:pt-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-brand text-2xl leading-tight font-bold tracking-tight sm:text-[1.75rem]">Pedidos</h1>
        {sound !== 'on' && (
          <Button variant="outline" size="sm" onClick={() => enableSound()} icon={<Icon icon={VolumeMute} />}>Ligar som dos pedidos</Button>
        )}
      </header>

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList>
          <TabsTrigger value="andamento">Em andamento{orders ? ` (${orders.length})` : ''}</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>
        <TabsContent value="andamento" className="pt-5">
          {!orders ? <BoardSkeleton /> : (
            <div className="grid gap-6 lg:grid-cols-3">
              {COLUMNS.map((c) => {
                const list = orders.filter((o) => c.statuses.includes(o.status));
                return (
                  <section key={c.id} className="flex flex-col gap-3" aria-labelledby={`col-${c.id}`}>
                    <h2 id={`col-${c.id}`} className="flex items-center gap-2 font-brand text-lg font-bold">
                      {c.title}
                      <span className="text-sm font-normal tabular-nums text-fg-3">{list.length}</span>
                    </h2>
                    {list.length === 0 ? (
                      <p className="rounded-panel border border-dashed border-line-strong px-4 py-6 text-center text-sm text-fg-2">{c.empty}</p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {list.map((o) => <li key={o.id}><OrderCard order={o} onOpen={open} /></li>)}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </TabsContent>
        <TabsContent value="historico" className="pt-5">
          {tab === 'historico' && <History />}
        </TabsContent>
      </Tabs>

      <Sheet open={!!current} onOpenChange={(v) => !v && open(null)}>
        <SheetContent>{shown && <OrderDetail order={current ?? shown} />}</SheetContent>
      </Sheet>
    </main>
  );
}

function BoardSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {[0, 1, 2].map((i) => <div key={i} className="flex flex-col gap-3"><Skeleton shape="text" className="h-5 w-32" /><Skeleton shape="block" className="h-36" /></div>)}
    </div>
  );
}

function Deadline({ order }: { order: Order }) {
  const now = useNow();
  const left = minutesLeft(order.promised_at, now);
  if (left < 0) return <Badge variant="danger">Atrasado {-left} min</Badge>;
  if (left <= 10) return <Badge variant="warn">Faltam {left} min</Badge>;
  return <Badge variant="neutral">Entregar até {hhmm(order.promised_at)}</Badge>;
}

const OrderCard = memo(function OrderCard({ order: o, onOpen }: { order: Order; onOpen: (id: string) => void }) {
  const now = useNow();
  const next = NEXT[o.status];
  const [pending, setPending] = useState(false);
  const toast = useToast();
  const items = o.items.reduce((s, i) => s + i.qty, 0);

  const advance = async () => {
    if (!next) return;
    setPending(true);
    try {
      await setOrderStatus(o.id, next.to);
      toast.show({ title: `#${o.code}: ${next.done}` });
    } finally {
      setPending(false);
    }
  };

  return (
    <Card variant={o.status === 'placed' ? 'surface' : 'outline'} className="gap-3 p-4">
      <button type="button" onClick={() => onOpen(o.id)} className="-m-1 flex flex-col gap-2 rounded-md p-1 text-start" aria-label={`Abrir pedido ${o.code} de ${o.customer_name}`}>
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-lg font-semibold tabular-nums">#{o.code}</span>
          <span className="text-xs text-fg-3">{since(o.created_at, now)}</span>
        </span>
        <span className="text-sm font-medium">{o.customer_name}</span>
        <span className="text-sm text-fg-2">
          {items} {items === 1 ? 'item' : 'itens'} · <span className="tabular-nums">{brl(o.total_cents)}</span> · {PAYMENT_LABEL[o.payment_method]}
        </span>
        <span className="flex flex-wrap gap-1.5">
          <Deadline order={o} />
          {o.vehicle === 'carro' && <Badge variant="outline">Precisa de carro</Badge>}
          {o.status === 'accepted' && <Badge variant="outline">Aceito, falta separar</Badge>}
        </span>
      </button>
      {next && (
        <Button variant={o.status === 'placed' ? 'primary' : 'solid'} size="sm" className="self-start" pending={pending} onClick={advance}>{next.label}</Button>
      )}
    </Card>
  );
});

function OrderDetail({ order: o }: { order: Order }) {
  const now = useNow();
  const next = NEXT[o.status];
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const firstAction = useRef<HTMLButtonElement>(null);

  const go = async (to: OrderStatus, done: string) => {
    setPending(true);
    try {
      await setOrderStatus(o.id, to);
      toast.show({ title: `#${o.code}: ${done}` });
    } finally {
      setPending(false);
    }
  };

  const a = o.address;
  return (
    <>
      <SheetHeader>
        <SheetTitle>Pedido #{o.code}</SheetTitle>
        <SheetDescription>{STATUS_LABEL[o.status]} · feito às {hhmm(o.created_at)}, {since(o.created_at, now)}</SheetDescription>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-6">
        <div className="flex flex-wrap gap-1.5"><Deadline order={o} />{o.vehicle === 'carro' && <Badge variant="outline">Precisa de carro</Badge>}</div>

        <section className="flex flex-col gap-2" aria-labelledby="cli">
          <h3 id="cli" className="text-base font-semibold">{o.customer_name}</h3>
          <p className="flex items-start gap-2 text-sm text-fg-2">
            <Icon icon={Location} className="mt-0.5 text-fg-3" />
            <span>
              {a.street}, {a.number}{a.complement ? `, ${a.complement}` : ''} · {a.district}
              {a.place_type === 'obra' && <> · <span className="text-fg">entrega em obra</span></>}
              {a.reference && <><br />Referência: {a.reference}</>}
            </span>
          </p>
          <a
            href={mapsUrl([`${a.street}, ${a.number}`, a.district, a.city])}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 w-fit items-center gap-2 rounded-control border border-line px-3 text-sm font-medium hover:bg-surface-2"
          >
            <Icon icon={MapIcon} className="text-accent-line" />Ver no Google Maps<Icon icon={Launch} size={14} className="text-fg-3" />
            <span className="sr-only"> (abre em outra aba)</span>
          </a>
          <a href={`tel:${o.customer_phone.replace(/\D/g, '')}`} className="flex items-center gap-2 text-sm text-fg-2 underline-offset-4 hover:underline">
            <Icon icon={Phone} className="text-fg-3" />{o.customer_phone}
          </a>
          {o.notes && <p className="rounded-field bg-surface px-3 py-2 text-sm">“{o.notes}”</p>}
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="itens">
          <h3 id="itens" className="text-base font-semibold">Itens</h3>
          <ul className="flex flex-col gap-3">
            {o.items.map((it) => (
              <li key={it.product_id} className="flex items-start gap-3">
                <ProductThumb src={it.image_url} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">{it.name}</p>
                  <p className="text-xs text-fg-3 tabular-nums">{brl(it.unit_price_cents)} por {UNIT_LABEL[it.unit]}</p>
                </div>
                <div className="text-end">
                  <p className="text-sm font-medium tabular-nums">{it.qty}×</p>
                  <p className="text-xs text-fg-3 tabular-nums">{brl(it.unit_price_cents * it.qty)}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-sm text-fg-2">Se faltar item: {SUBSTITUTION_LABEL[o.substitution_policy].toLowerCase()}.</p>
        </section>

        <Separator />

        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-fg-2">Subtotal</dt><dd className="tabular-nums">{brl(o.subtotal_cents)}</dd>
          <dt className="text-fg-2">Entrega</dt><dd className="tabular-nums">{o.delivery_fee_cents ? brl(o.delivery_fee_cents) : 'Grátis'}</dd>
          <dt className="font-semibold">Total</dt><dd className="font-semibold tabular-nums">{brl(o.total_cents)}</dd>
          <dt className="pt-2 text-fg-2">Pagamento</dt><dd className="pt-2">{PAYMENT_LABEL[o.payment_method]}</dd>
          {o.change_for_cents && <><dt className="text-fg-2">Troco para</dt><dd className="tabular-nums">{brl(o.change_for_cents)} (levar {brl(o.change_for_cents - o.total_cents)})</dd></>}
        </dl>

        <section className="flex flex-col gap-2" aria-labelledby="linha">
          <h3 id="linha" className="text-base font-semibold">Andamento</h3>
          <ol className="flex flex-col gap-1.5">
            {o.events.map((e, i) => (
              <li key={i} className="flex justify-between gap-3 text-sm">
                <span className="text-fg-2">{STATUS_LABEL[e.status]}</span>
                <time className="text-fg-3" dateTime={e.at}>{hhmm(e.at)}</time>
              </li>
            ))}
          </ol>
        </section>
      </SheetBody>
      {next && (
        <SheetFooter>
          {o.status === 'placed' && (
            <Button variant="outline" size="lg" onClick={() => setRejectOpen(true)}>Recusar</Button>
          )}
          <Button ref={firstAction} size="lg" className="flex-1" pending={pending} onClick={() => go(next.to, next.done)}>{next.label}</Button>
        </SheetFooter>
      )}

      <AlertDialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Recusar o pedido #{o.code}?</AlertDialogTitle>
            <AlertDialogDescription>O cliente recebe o aviso na hora e não paga nada. Recusas frequentes baixam a posição da loja no app.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Voltar</Button>} />
            <Button variant="destructive" pending={pending} onClick={async () => { await go('rejected', 'Pedido recusado.'); setRejectOpen(false); }}>Recusar pedido</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

type HistSort = 'code' | 'customer' | 'created' | 'status' | 'payment' | 'total';
const HIST_STATUS = [
  { id: 'all', label: 'Todos' },
  { id: 'delivered', label: 'Entregues' },
  { id: 'canceled', label: 'Cancelados' },
  { id: 'rejected', label: 'Recusados' },
] as const;

function History() {
  const [list, setList] = useState<Order[] | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<(typeof HIST_STATUS)[number]['id']>('all');
  const [days, setDays] = useState<'1' | '7' | '30' | 'all'>('all');
  const [payment, setPayment] = useState<string>('all');
  const [sort, setSort] = useState<SortState<HistSort>>({ key: 'created', dir: 'desc' });
  useEffect(() => { api.orders('history').then(setList); }, []);

  const rows = useMemo(() => {
    if (!list) return null;
    const term = q.trim().toLowerCase().replace(/^#/, '');
    const since = days === 'all' ? 0 : Date.now() - Number(days) * 864e5;
    const val: Record<HistSort, (o: Order) => string | number> = {
      code: (o) => Number(o.code), customer: (o) => o.customer_name, created: (o) => o.created_at,
      status: (o) => STATUS_LABEL[o.status], payment: (o) => PAYMENT_LABEL[o.payment_method], total: (o) => o.total_cents,
    };
    const sign = sort.dir === 'asc' ? 1 : -1;
    return list
      .filter((o) => (status === 'all' || o.status === status)
        && (payment === 'all' || o.payment_method === payment)
        && (!since || Date.parse(o.created_at) >= since)
        && (!term || String(o.code).includes(term) || o.customer_name.toLowerCase().includes(term)))
      .sort((a, b) => {
        const x = val[sort.key](a), y = val[sort.key](b);
        return sign * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR'));
      });
  }, [list, q, status, days, payment, sort]);

  if (!list || !rows) return <Skeleton shape="block" className="h-96" />;
  if (!list.length) return <Empty><EmptyTitle>Sem pedidos ainda</EmptyTitle><EmptyDescription>Os pedidos entregues e cancelados ficam aqui.</EmptyDescription></Empty>;
  const revenue = rows.filter((o) => o.status === 'delivered').reduce((t, o) => t + o.total_cents, 0);
  const head = (label: string, k: HistSort, end = false) => (
    <TableHead aria-sort={ariaSort(sort, k)} className={end ? 'text-end' : undefined}><SortButton label={label} k={k} sort={sort} onSort={setSort} /></TableHead>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Buscar por número do pedido ou cliente</span>
          <Icon icon={Search} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-fg-3" />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Número do pedido ou cliente…" className="w-full ps-9" />
        </label>
        <Segmented value={days} onValueChange={(v) => setDays(v as typeof days)} aria-label="Período">
          <SegmentedItem value="1">Hoje</SegmentedItem>
          <SegmentedItem value="7">7 dias</SegmentedItem>
          <SegmentedItem value="30">30 dias</SegmentedItem>
          <SegmentedItem value="all">Tudo</SegmentedItem>
        </Segmented>
        <Select value={payment} onValueChange={(v) => setPayment(String(v))} items={[{ value: 'all', label: 'Todos os pagamentos' }, ...Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))]}>
          <SelectTrigger aria-label="Pagamento" className="min-w-48" />
          <SelectContent>
            <SelectItem value="all">Todos os pagamentos</SelectItem>
            {Object.entries(PAYMENT_LABEL).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Situação">
        {HIST_STATUS.map((s) => <Chip key={s.id} pressed={status === s.id} onPressedChange={() => setStatus(s.id)}>{s.label}</Chip>)}
        <p className="ms-auto text-sm text-fg-2 tabular-nums">{rows.length} {rows.length === 1 ? 'pedido' : 'pedidos'} · {brl(revenue)} entregues</p>
      </div>
      {rows.length === 0 ? (
        <Empty><EmptyTitle>Nenhum pedido com esses filtros</EmptyTitle><EmptyDescription>Mude o período ou a situação.</EmptyDescription></Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {head('Pedido', 'code')}
              {head('Cliente', 'customer')}
              {head('Quando', 'created')}
              {head('Situação', 'status')}
              {head('Pagamento', 'payment')}
              {head('Total', 'total', true)}
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr]:[content-visibility:auto] [&_tr]:[contain-intrinsic-size:auto_48px]">
            {rows.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-medium tabular-nums">#{o.code}</TableCell>
                <TableCell>{o.customer_name}</TableCell>
                <TableCell className="text-fg-2 tabular-nums">{shortDate(o.created_at)}, {hhmm(o.created_at)}</TableCell>
                <TableCell><Status status={statusDot(o.status)} label={STATUS_LABEL[o.status]} /></TableCell>
                <TableCell className="text-fg-2">{PAYMENT_LABEL[o.payment_method]}</TableCell>
                <TableCell className="text-end tabular-nums">{brl(o.total_cents)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
