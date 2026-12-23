import { useEffect, useState } from 'react';
import type { Metrics } from '@/lib/api/types';
import { Segmented, SegmentedItem } from '@/components/lime/ui/segmented';
import { List, ListItem, ListIcon } from '@/components/lime/ui/list';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { Insight } from '@/components/lime/ai/insight';
import { Empty, EmptyDescription, EmptyTitle } from '@/components/lime/ui/empty';
import { Box, DeliveryTruck, Icon, StarFilled, Timer, ViewOff, Warning } from '@/components/lime/icon';
import { api, useActiveOrders, useNow, useStoreInfo } from '../lib/store';
import { brl, int, since, STATUS_LABEL } from '../lib/format';
import { navigate } from '../lib/router';
import { ProductThumb } from '../ui';

const PERIODS = { '1': 'hoje', '7': 'nos últimos 7 dias', '30': 'nos últimos 30 dias' } as const;

function greeting(now: number) {
  const h = new Date(now).getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function Resumo() {
  const store = useStoreInfo();
  const orders = useActiveOrders() ?? [];
  const now = useNow();
  const [days, setDays] = useState<keyof typeof PERIODS>('7');
  const [m, setM] = useState<Metrics | null>(null);
  const [stock, setStock] = useState<{ none: number; low: number; inactive: number } | null>(null);

  useEffect(() => {
    let live = true;
    setM(null);
    api.metrics(Number(days)).then((r) => live && setM(r));
    return () => { live = false; };
  }, [days]);

  useEffect(() => {
    Promise.all([
      api.products({ status: 'no_stock', limit: 1 }),
      api.products({ status: 'low_stock', limit: 1 }),
      api.products({ status: 'inactive', limit: 1 }),
    ]).then(([a, b, c]) => setStock({ none: a.total, low: b.total, inactive: c.total }));
  }, []);

  const waiting = orders.filter((o) => o.status === 'placed');
  const late = orders.filter((o) => Date.parse(o.promised_at) < now);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 pt-6 pb-10 sm:px-6 lg:px-8 lg:pt-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-brand text-2xl leading-tight font-bold tracking-tight sm:text-[1.75rem]">{greeting(now)}, {store?.name ?? 'equipe'}</h1>
        <p className="text-sm text-fg-2">
          {orders.length === 0
            ? 'Nenhum pedido em andamento agora.'
            : `${orders.length} ${orders.length === 1 ? 'pedido em andamento' : 'pedidos em andamento'}${late.length ? `, ${late.length} passando do prazo` : ''}.`}
        </p>
      </header>

      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3" aria-labelledby="agora">
            <h2 id="agora" className="font-brand text-lg font-bold">Agora</h2>
            {orders.length === 0 ? (
              <Empty className="rounded-panel bg-surface">
                <EmptyTitle>Tudo em dia</EmptyTitle>
                <EmptyDescription>Quando chegar um pedido, ele aparece aqui e o alarme toca.</EmptyDescription>
              </Empty>
            ) : (
              <List variant="grouped">
                {orders.slice(0, 5).map((o) => (
                  <ListItem
                    key={o.id}
                    leading={<ListIcon icon={o.status === 'placed' ? DeliveryTruck : Timer} tone={o.status === 'placed' ? 'accent' : 'neutral'} />}
                    title={`#${o.code} · ${o.customer_name}`}
                    description={`${STATUS_LABEL[o.status]} · ${since(o.created_at, now)}`}
                    trailing={<span className="text-sm tabular-nums text-fg">{brl(o.total_cents)}</span>}
                    onClick={() => navigate(`/?id=${o.id}`)}
                    chevron
                  />
                ))}
              </List>
            )}
            {waiting.length > 0 && (
              <p className="text-sm text-fg-2">{waiting.length === 1 ? '1 pedido espera você aceitar.' : `${waiting.length} pedidos esperam você aceitar.`}</p>
            )}
          </section>

          <section className="flex flex-col gap-4" aria-labelledby="vendas">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="vendas" className="font-brand text-lg font-bold">Vendas</h2>
              <Segmented value={days} onValueChange={(v) => setDays(v as keyof typeof PERIODS)} size="sm" aria-label="Período">
                <SegmentedItem value="1">Hoje</SegmentedItem>
                <SegmentedItem value="7">7 dias</SegmentedItem>
                <SegmentedItem value="30">30 dias</SegmentedItem>
              </Segmented>
            </div>
            {!m ? (
              <div className="flex flex-col gap-3"><Skeleton shape="text" className="h-9 w-56" /><Skeleton shape="block" className="h-40" /></div>
            ) : (
              <>
                <div className="flex flex-col gap-1">
                  <p className="text-3xl leading-tight font-semibold tracking-tight tabular-nums">{brl(m.revenue_cents)}</p>
                  <p className="text-sm text-fg-2">em {int(m.orders)} {m.orders === 1 ? 'pedido entregue' : 'pedidos entregues'} {PERIODS[days]}</p>
                </div>
                {m.by_day.length > 1 && (
                  <Insight
                    title={trendSentence(m)}
                    figure={brl(m.by_day[m.by_day.length - 1].revenue_cents)}
                    basis="vendido hoje"
                    points={m.by_day.map((d) => d.revenue_cents)}
                  />
                )}
                <List variant="grouped">
                  <ListItem title="Ticket médio" trailing={<span className="text-sm tabular-nums">{brl(m.avg_ticket_cents)}</span>} />
                  <ListItem title="Entregues no prazo" trailing={<span className="text-sm tabular-nums">{m.on_time_pct == null ? 'Sem dados' : `${m.on_time_pct}%`}</span>} />
                  <ListItem
                    title="Avaliação dos clientes"
                    description={`${int(m.reviews)} avaliações`}
                    trailing={<span className="flex items-center gap-1 text-sm tabular-nums"><StarFilledMark />{m.avg_rating?.toLocaleString('pt-BR') ?? 'Sem notas'}</span>}
                  />
                  <ListItem title="Pedidos com problema" trailing={<span className="text-sm tabular-nums">{m.issue_pct == null ? 'Sem dados' : `${m.issue_pct.toLocaleString('pt-BR')}%`}</span>} />
                  <ListItem title="Clientes que voltaram em 30 dias" trailing={<span className="text-sm tabular-nums">{m.repurchase_30d_pct == null ? 'Sem dados' : `${m.repurchase_30d_pct}%`}</span>} />
                </List>
              </>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3" aria-labelledby="atencao">
            <h2 id="atencao" className="font-brand text-lg font-bold">Catálogo pede atenção</h2>
            {!stock ? <Skeleton shape="block" className="h-36" /> : (
              <List variant="grouped">
                <ListItem leading={<ListIcon icon={Warning} tone="danger" />} title="Sem estoque" description="Não aparecem para o cliente" trailing={<span className="text-sm tabular-nums">{int(stock.none)}</span>} onClick={() => navigate('/catalogo?status=no_stock')} chevron />
                <ListItem leading={<ListIcon icon={Box} />} title="Estoque baixo" description="5 unidades ou menos" trailing={<span className="text-sm tabular-nums">{int(stock.low)}</span>} onClick={() => navigate('/catalogo?status=low_stock')} chevron />
                <ListItem leading={<ListIcon icon={ViewOff} />} title="Pausados" description="Escondidos do app por você" trailing={<span className="text-sm tabular-nums">{int(stock.inactive)}</span>} onClick={() => navigate('/catalogo?status=inactive')} chevron />
              </List>
            )}
          </section>

          <section className="flex flex-col gap-3" aria-labelledby="top">
            <h2 id="top" className="font-brand text-lg font-bold">Mais vendidos</h2>
            {!m ? <Skeleton shape="block" className="h-56" /> : m.top_products.length === 0 ? (
              <p className="text-sm text-fg-2">Ainda sem vendas neste período.</p>
            ) : (
              <List variant="grouped">
                {m.top_products.map((p) => (
                  <ListItem key={p.product_id} leading={<ProductThumb src={p.image_url} size={40} />} title={<span className="line-clamp-2">{p.name}</span>} trailing={<span className="text-sm whitespace-nowrap tabular-nums text-fg-2">{int(p.qty)} un</span>} />
                ))}
              </List>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function StarFilledMark() {
  return <Icon icon={StarFilled} size={16} className="text-accent-line" />;
}

function trendSentence(m: Metrics) {
  const pts = m.by_day.map((d) => d.revenue_cents);
  const half = Math.floor(pts.length / 2);
  const a = pts.slice(0, half).reduce((s, v) => s + v, 0);
  const b = pts.slice(half).reduce((s, v) => s + v, 0);
  if (!a && !b) return 'Ainda sem vendas no período';
  if (b > a * 1.1) return 'As vendas subiram na segunda metade do período';
  if (b < a * 0.9) return 'As vendas caíram na segunda metade do período';
  return 'As vendas ficaram estáveis no período';
}
