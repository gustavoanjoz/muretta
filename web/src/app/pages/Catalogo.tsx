// Catálogo de loja grande (12 mil itens no modo demonstração). Só as linhas visíveis existem no DOM,
// a busca espera o lojista parar de digitar, e editar uma linha não redesenha as outras.
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Category, Product, ProductQuery } from '@/lib/api/types';
import { Input, fieldControl } from '@/components/lime/ui/input';
import { Field, FieldDescription, FieldLabel } from '@/components/lime/ui/field';
import { Chip } from '@/components/lime/ui/chip';
import { Checkbox } from '@/components/lime/ui/checkbox';
import { Switch } from '@/components/lime/ui/switch';
import { Button } from '@/components/lime/ui/button';
import { Empty, EmptyActions, EmptyDescription, EmptyTitle } from '@/components/lime/ui/empty';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/lime/ui/sheet';
import { useToast } from '@/components/lime/ui/toast';
import { Camera, Delete, Filter, Icon, Search } from '@/components/lime/icon';
import { Segmented, SegmentedItem } from '@/components/lime/ui/segmented';
import { SortHeader, type SortState } from '../ui';
import { cn } from '@/lib/lime/utils';
import { api } from '../lib/store';
import { brl, centsToMoney, int, maskInt, maskMoney, moneyToCents, UNIT_LABEL } from '../lib/format';
import { navigate, useLocation } from '../lib/router';
import { ProductThumb } from '../ui';

type Status = NonNullable<ProductQuery['status']>;
type Sort = NonNullable<ProductQuery['sort']>;
const STATUS: { id: Status; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'active', label: 'No app' },
  { id: 'inactive', label: 'Pausados' },
  { id: 'no_stock', label: 'Sem estoque' },
  { id: 'low_stock', label: 'Estoque baixo' },
];
// Filtros avançados (painel "Filtros"). Ficam como texto para os campos com máscara.
type Filters = { categories: string[]; priceMin: string; priceMax: string; stockMin: string; stockMax: string; image: 'all' | 'with' | 'without'; updated: 'any' | '1' | '7' | '30' };
const NO_FILTERS: Filters = { categories: [], priceMin: '', priceMax: '', stockMin: '', stockMax: '', image: 'all', updated: 'any' };
const UPDATED_LABEL = { any: 'Qualquer data', '1': 'Hoje', '7': 'Últimos 7 dias', '30': 'Últimos 30 dias' } as const;
function activeFilters(f: Filters, cats: Category[]): { key: string; label: string; clear: (f: Filters) => Filters }[] {
  const out: { key: string; label: string; clear: (f: Filters) => Filters }[] = [];
  for (const id of f.categories) out.push({ key: `c-${id}`, label: cats.find((c) => c.id === id)?.name ?? id, clear: (x) => ({ ...x, categories: x.categories.filter((c) => c !== id) }) });
  if (f.priceMin || f.priceMax) out.push({ key: 'price', label: f.priceMin && f.priceMax ? `R$ ${f.priceMin} a R$ ${f.priceMax}` : f.priceMin ? `A partir de R$ ${f.priceMin}` : `Até R$ ${f.priceMax}`, clear: (x) => ({ ...x, priceMin: '', priceMax: '' }) });
  if (f.stockMin || f.stockMax) out.push({ key: 'stock', label: f.stockMin && f.stockMax ? `Estoque de ${f.stockMin} a ${f.stockMax}` : f.stockMin ? `Estoque a partir de ${f.stockMin}` : `Estoque até ${f.stockMax}`, clear: (x) => ({ ...x, stockMin: '', stockMax: '' }) });
  if (f.image !== 'all') out.push({ key: 'img', label: f.image === 'with' ? 'Com foto' : 'Sem foto', clear: (x) => ({ ...x, image: 'all' }) });
  if (f.updated !== 'any') out.push({ key: 'upd', label: `Alterados: ${UPDATED_LABEL[f.updated].toLowerCase()}`, clear: (x) => ({ ...x, updated: 'any' }) });
  return out;
}
const PAGE = 200;
const ROW = 64;
const GRID = 'grid grid-cols-[2.5rem_minmax(14rem,1fr)_9rem_8rem_7rem_5rem] items-center gap-3 px-2';
// Classes das linhas calculadas uma vez: juntar classes a cada linha, a cada rolagem, pesa em PC fraco.
// Os campos da linha são <input> simples com o estilo do Input do Lime (fieldControl), bem mais leves.
const ROW_BASE = cn(GRID, 'h-full border-b border-line');
const ROW_CLASS = {
  idle: cn(ROW_BASE, 'hover:bg-surface'),
  idleOff: cn(ROW_BASE, 'hover:bg-surface text-fg-2'),
  checked: cn(ROW_BASE, 'bg-accent-wash'),
  checkedOff: cn(ROW_BASE, 'bg-accent-wash text-fg-2'),
};
const MONEY_INPUT = cn(fieldControl({ size: 'sm' }), 'ps-8 text-end tabular-nums');
const STOCK_INPUT = cn(fieldControl({ size: 'sm' }), 'text-end tabular-nums');
const STOCK_LOW = cn(STOCK_INPUT, 'border-warn');
const STOCK_NONE = cn(STOCK_INPUT, 'border-danger');

export default function Catalogo() {
  const { params } = useLocation();
  const toast = useToast();
  const [cats, setCats] = useState<Category[]>([]);
  const [q, setQ] = useState('');
  const query = useDeferredValue(q);
  const [debounced, setDebounced] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [status, setStatus] = useState<Status>((params.get('status') as Status) || 'all');
  const [sort, setSort] = useState<SortState<Sort>>({ key: 'name', dir: 'asc' });
  const [rows, setRows] = useState<Product[] | null>(null);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Product | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const loadingMore = useRef(false);
  const reqId = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { api.categories().then(setCats); }, []);
  useEffect(() => { const t = setTimeout(() => setDebounced(query.trim()), 180); return () => clearTimeout(t); }, [query]);

  const baseQuery = useMemo<ProductQuery>(() => ({
    q: debounced || undefined,
    categories: filters.categories.length ? filters.categories : undefined,
    price_min: filters.priceMin ? moneyToCents(filters.priceMin) : undefined,
    price_max: filters.priceMax ? moneyToCents(filters.priceMax) : undefined,
    stock_min: filters.stockMin ? Number(filters.stockMin) : undefined,
    stock_max: filters.stockMax ? Number(filters.stockMax) : undefined,
    has_image: filters.image === 'all' ? undefined : filters.image === 'with',
    updated_days: filters.updated === 'any' ? undefined : Number(filters.updated),
    status,
    sort: sort.key,
    dir: sort.dir,
    limit: PAGE,
  }), [debounced, filters, status, sort]);

  // Troca de filtro: busca do zero e descarta respostas antigas que cheguem atrasadas.
  useEffect(() => {
    const id = ++reqId.current;
    setRows(null);
    setSelected(new Set());
    scrollRef.current?.scrollTo({ top: 0 });
    api.products(baseQuery).then((r) => {
      if (id !== reqId.current) return;
      setRows(r.products);
      setTotal(r.total);
      setCursor(r.next_cursor);
    });
  }, [baseQuery]);

  const loadMore = useCallback(() => {
    if (!cursor || loadingMore.current) return;
    loadingMore.current = true;
    const id = reqId.current;
    api.products({ ...baseQuery, cursor }).then((r) => {
      loadingMore.current = false;
      if (id !== reqId.current) return;
      setRows((prev) => [...(prev ?? []), ...r.products]);
      setCursor(r.next_cursor);
    });
  }, [cursor, baseQuery]);

  const virtual = useVirtualizer({
    count: rows?.length ?? 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW,
    overscan: 8,
  });
  const items = virtual.getVirtualItems();
  const last = items[items.length - 1];
  useEffect(() => {
    if (rows && last && last.index > rows.length - 40) loadMore();
  }, [last?.index, rows, loadMore]);

  // Salva uma mudança e mostra na linha antes da resposta; volta atrás se a API recusar.
  const patch = useCallback(async (p: Product, change: Partial<Product>, label: string) => {
    const before = p;
    const apply = (next: Product) => setRows((prev) => prev?.map((x) => (x.id === next.id ? next : x)) ?? prev);
    apply({ ...p, ...change });
    try {
      const saved = await api.updateProduct(p.id, change);
      apply(saved);
      toast.show({
        title: label,
        action: { label: 'Desfazer', onClick: () => { apply(before); api.updateProduct(p.id, pickKeys(before, Object.keys(change) as (keyof Product)[])); } },
      });
    } catch {
      apply(before);
      toast.show({ title: 'Não foi possível salvar. Tente de novo.' });
    }
  }, [toast]);

  const toggle = useCallback((id: string, on: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
  }, []);

  const openEdit = useCallback((p: Product) => { setEditing(p); setSheetOpen(true); }, []);

  const bulk = async (change: { is_active?: boolean; stock_qty?: number }, label: string) => {
    const ids = [...selected];
    await api.bulkUpdateProducts(ids, change);
    setRows((prev) => prev?.map((x) => (selected.has(x.id) ? { ...x, ...change } : x)) ?? prev);
    setSelected(new Set());
    toast.show({ title: `${int(ids.length)} ${ids.length === 1 ? 'produto' : 'produtos'}: ${label}` });
  };

  const allLoaded = rows?.length ?? 0;
  const allChecked = allLoaded > 0 && selected.size === allLoaded;
  const chips = activeFilters(filters, cats);
  const filtered = !!debounced || chips.length > 0 || status !== 'all';
  const clearAll = () => { setQ(''); setFilters(NO_FILTERS); setStatus('all'); navigate('/catalogo', true); };

  return (
    <main className="mx-auto flex h-0 min-h-[36rem] w-full max-w-7xl flex-1 flex-col gap-4 px-4 pt-6 pb-4 sm:px-6 lg:px-8 lg:pt-8 lg:pb-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-brand text-2xl leading-tight font-bold tracking-tight sm:text-[1.75rem]">Catálogo</h1>
        <p className="text-sm text-fg-2 tabular-nums">{rows ? `${int(total)} ${total === 1 ? 'produto' : 'produtos'}${filtered ? ' encontrados' : ''}` : ' '}</p>
      </header>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-64 flex-1">
            <span className="sr-only">Buscar por nome, código ou código de barras</span>
            <Icon icon={Search} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-fg-3" />
            <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, código ou código de barras…" autoFocus={params.get('busca') === '1'} className="w-full ps-9" />
          </label>
          <Button variant="outline" onClick={() => setFiltersOpen(true)} icon={<Icon icon={Filter} />}>
            Filtros{chips.length > 0 && <span className="ms-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-nav-active px-1.5 text-[11px] font-semibold text-nav-active-fg tabular-nums">{chips.length}</span>}
          </Button>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Situação">
          {STATUS.map((s) => (
            <Chip key={s.id} pressed={status === s.id} onPressedChange={() => { setStatus(s.id); navigate(s.id === 'all' ? '/catalogo' : `/catalogo?status=${s.id}`, true); }}>
              {s.label}
            </Chip>
          ))}
          {chips.length > 0 && <span aria-hidden="true" className="mx-1 w-px self-stretch bg-line" />}
          {chips.map((c) => (
            <Chip key={c.key} pressed onPressedChange={() => setFiltersOpen(true)} onRemove={() => setFilters(c.clear)} removeLabel={`Tirar filtro ${c.label}`}>{c.label}</Chip>
          ))}
          {chips.length > 1 && <Button variant="link" size="sm" className="ms-1" onClick={() => setFilters(NO_FILTERS)}>Limpar filtros</Button>}
        </div>
      </div>

      {selected.size > 0 && (
        <div role="region" aria-label="Ações em massa" className="flex flex-wrap items-center gap-2 rounded-panel bg-accent-wash px-3 py-2">
          <p className="me-auto text-sm font-medium tabular-nums">{int(selected.size)} {selected.size === 1 ? 'selecionado' : 'selecionados'}</p>
          <Button variant="secondary" size="sm" onClick={() => bulk({ is_active: false }, 'pausados no app')}>Pausar no app</Button>
          <Button variant="secondary" size="sm" onClick={() => bulk({ is_active: true }, 'de volta ao app')}>Mostrar no app</Button>
          <Button variant="secondary" size="sm" onClick={() => bulk({ stock_qty: 0 }, 'estoque zerado')}>Zerar estoque</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Limpar seleção</Button>
        </div>
      )}

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-panel border border-line">
        <div ref={scrollRef} className="absolute inset-0 overflow-auto overscroll-contain" role="table" aria-label="Produtos" aria-rowcount={total + 1}>
          <div className="min-w-[48rem]">
            <div role="row" className={cn(GRID, 'sticky top-0 z-[1] h-10 border-b border-line bg-surface text-xs font-medium text-fg-3')}>
              <span role="columnheader" className="flex justify-center">
                <Checkbox
                  checked={allChecked}
                  indeterminate={selected.size > 0 && !allChecked}
                  onCheckedChange={(on) => setSelected(on && rows ? new Set(rows.map((r) => r.id)) : new Set())}
                  aria-label="Selecionar todos os carregados"
                  disabled={!rows?.length}
                />
              </span>
              <SortHeader label="Produto" k="name" sort={sort} onSort={setSort} />
              <SortHeader label="Categoria" k="category" sort={sort} onSort={setSort} />
              <SortHeader label="Preço" k="price" sort={sort} onSort={setSort} align="end" />
              <SortHeader label="Estoque" k="stock" sort={sort} onSort={setSort} align="end" />
              <SortHeader label="No app" k="active" sort={sort} onSort={setSort} align="center" />
            </div>

            {!rows ? (
              <div className="flex flex-col gap-2 p-3">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} shape="text" className="h-10" />)}</div>
            ) : rows.length === 0 ? (
              <Empty>
                <EmptyTitle>Nenhum produto encontrado</EmptyTitle>
                <EmptyDescription>Tente outro nome, ou limpe os filtros.</EmptyDescription>
                <EmptyActions>
                  <Button variant="outline" onClick={clearAll}>Limpar filtros</Button>
                </EmptyActions>
              </Empty>
            ) : (
              <div role="rowgroup" style={{ height: virtual.getTotalSize(), position: 'relative' }}>
                {items.map((v) => {
                  const p = rows[v.index];
                  // Chave por posição reciclada: rolar atualiza linhas que já existem em vez de criar novas.
                  return (
                    <div key={v.index % 64} role="row" aria-rowindex={v.index + 2} className="absolute inset-x-0 top-0 [contain:strict]" style={{ transform: `translateY(${v.start}px)`, height: ROW }}>
                      <Row p={p} cat={cats} checked={selected.has(p.id)} onToggle={toggle} onPatch={patch} onEdit={openEdit} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent>
          {filtersOpen && <FilterPanel value={filters} cats={cats} onApply={(f) => { setFilters(f); setFiltersOpen(false); }} />}
        </SheetContent>
      </Sheet>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          {editing && <EditProduct key={editing.id} p={rows?.find((r) => r.id === editing.id) ?? editing} cats={cats} onSave={async (change) => { await patch(editing, change, 'Produto salvo'); setSheetOpen(false); }} />}
        </SheetContent>
      </Sheet>
    </main>
  );
}

function pickKeys<T extends object>(o: T, keys: (keyof T)[]) {
  const out: Partial<T> = {};
  for (const k of keys) out[k] = o[k];
  return out;
}

type RowProps = {
  p: Product;
  cat: Category[];
  checked: boolean;
  onToggle: (id: string, on: boolean) => void;
  onPatch: (p: Product, change: Partial<Product>, label: string) => void;
  onEdit: (p: Product) => void;
};

const Row = memo(function Row({ p, cat, checked, onToggle, onPatch, onEdit }: RowProps) {
  const catName = cat.find((c) => c.id === p.category_id)?.name ?? '';
  return (
    <div className={ROW_CLASS[`${checked ? 'checked' : 'idle'}${p.is_active ? '' : 'Off'}` as keyof typeof ROW_CLASS]}>
      <span role="cell" className="flex justify-center">
        <Checkbox checked={checked} onCheckedChange={(on) => onToggle(p.id, on)} aria-label={`Selecionar ${p.name}`} />
      </span>
      <span role="cell" className="flex min-w-0 items-center gap-3">
        <ProductThumb src={p.image_url} size={40} />
        <span className="min-w-0">
          <button type="button" onClick={() => onEdit(p)} className="block max-w-full truncate rounded-sm text-start text-sm font-medium text-fg underline-offset-4 hover:underline">
            {p.name}
          </button>
          <span className="block truncate text-xs text-fg-3 tabular-nums">Cód. {p.sku}{p.ean ? ` · ${p.ean}` : ''}</span>
        </span>
      </span>
      <span role="cell" className="truncate text-sm text-fg-2">{catName}</span>
      <span role="cell"><InlineMoney key={p.id} p={p} onPatch={onPatch} /></span>
      <span role="cell"><InlineStock key={p.id} p={p} onPatch={onPatch} /></span>
      <span role="cell" className="flex justify-center">
        <Switch
          checked={p.is_active}
          onCheckedChange={(on) => onPatch(p, { is_active: on }, on ? 'Produto de volta ao app' : 'Produto pausado no app')}
          aria-label={`${p.name} no app`}
        />
      </span>
    </div>
  );
});

// Edição direta na linha: Enter ou sair do campo salva, Esc desfaz.
function InlineMoney({ p, onPatch }: { p: Product; onPatch: RowProps['onPatch'] }) {
  const [v, setV] = useState(centsToMoney(p.price_cents));
  useEffect(() => setV(centsToMoney(p.price_cents)), [p.price_cents]);
  const commit = () => {
    const cents = moneyToCents(v);
    if (cents > 0 && cents !== p.price_cents) onPatch(p, { price_cents: cents }, `Preço alterado para ${brl(cents)}`);
    else setV(centsToMoney(p.price_cents));
  };
  return (
    <label className="relative block">
      <span className="sr-only">Preço de {p.name}</span>
      <span aria-hidden="true" className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-xs text-fg-3">R$</span>
      <input
        inputMode="numeric"
        value={v}
        onChange={(e) => setV(maskMoney(e.target.value))}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setV(centsToMoney(p.price_cents)); e.currentTarget.blur(); } }}
        className={MONEY_INPUT}
      />
    </label>
  );
}

function InlineStock({ p, onPatch }: { p: Product; onPatch: RowProps['onPatch'] }) {
  const [v, setV] = useState(String(p.stock_qty));
  useEffect(() => setV(String(p.stock_qty)), [p.stock_qty]);
  const commit = () => {
    const n = Number(v || '0');
    if (n !== p.stock_qty) onPatch(p, { stock_qty: n }, `Estoque alterado para ${int(n)}`);
    else setV(String(p.stock_qty));
  };
  const cls = p.stock_qty === 0 ? STOCK_NONE : p.stock_qty <= 5 ? STOCK_LOW : STOCK_INPUT;
  return (
    <label className="block">
      <span className="sr-only">Estoque de {p.name}{p.stock_qty === 0 ? ', sem estoque' : p.stock_qty <= 5 ? ', estoque baixo' : ''}</span>
      <input
        inputMode="numeric"
        value={v}
        onChange={(e) => setV(maskInt(e.target.value))}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setV(String(p.stock_qty)); e.currentTarget.blur(); } }}
        className={cls}
      />
    </label>
  );
}

function EditProduct({ p, cats, onSave }: { p: Product; cats: Category[]; onSave: (c: Partial<Product>) => Promise<void> }) {
  const [name, setName] = useState(p.name);
  const [price, setPrice] = useState(centsToMoney(p.price_cents));
  const [stock, setStock] = useState(String(p.stock_qty));
  const [active, setActive] = useState(p.is_active);
  const [image, setImage] = useState<string | null>(p.image_url);
  const [imageError, setImageError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const catName = cats.find((c) => c.id === p.category_id)?.name;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    try {
      await onSave({ name: name.trim() || p.name, price_cents: moneyToCents(price) || p.price_cents, stock_qty: Number(stock || '0'), is_active: active, image_url: image });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="contents">
      <SheetHeader>
        <SheetTitle>Editar produto</SheetTitle>
        <SheetDescription>{catName} · Cód. {p.sku}</SheetDescription>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-5">
        <ProductPhoto
          src={image}
          error={imageError}
          onPick={(file) => {
            if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
              setImageError('Use uma foto JPG, PNG ou WebP de até 5 MB.');
              return;
            }
            setImageError(null);
            // Prévia local na hora; com a API real, o arquivo sobe ao salvar.
            setImage(URL.createObjectURL(file));
          }}
          onRemove={() => setImage(null)}
        />
        <Field>
          <FieldLabel>Nome no app</FieldLabel>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel>Preço (R$ por {UNIT_LABEL[p.unit]})</FieldLabel>
            <Input inputMode="numeric" value={price} onChange={(e) => setPrice(maskMoney(e.target.value))} className="tabular-nums" />
          </Field>
          <Field>
            <FieldLabel>Estoque</FieldLabel>
            <Input inputMode="numeric" value={stock} onChange={(e) => setStock(maskInt(e.target.value))} className="tabular-nums" />
          </Field>
        </div>
        <Field className="flex-row items-center justify-between gap-4">
          <span className="flex flex-col gap-0.5">
            <FieldLabel>Mostrar no app</FieldLabel>
            <FieldDescription>Pausado, o produto some da busca e da loja.</FieldDescription>
          </span>
          <Switch checked={active} onCheckedChange={setActive} />
        </Field>
        {p.ean && <p className="text-sm text-fg-2">Código de barras {p.ean}</p>}
      </SheetBody>
      <SheetFooter>
        <Button type="submit" size="lg" className="flex-1" pending={pending}>Salvar produto</Button>
      </SheetFooter>
    </form>
  );
}

/** Foto do produto no editor: prévia grande, trocar (clique ou arrastar) e remover. */
function ProductPhoto({ src, error, onPick, onRemove }: { src: string | null; error: string | null; onPick: (f: File) => void; onRemove: () => void }) {
  const [over, setOver] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onPick(f); }}
        className={cn('flex items-center gap-4 rounded-panel border bg-page p-3', over ? 'border-accent-line bg-accent-wash' : 'border-line')}
      >
        <ProductThumb src={src} size={96} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-sm font-medium">Foto do produto</p>
          <p className="text-xs text-fg-3">JPG, PNG ou WebP, até 5 MB. Fundo branco fica melhor. Arraste a foto aqui ou escolha.</p>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-control border border-line bg-raised px-3 text-sm font-medium hover:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:outline-accent-line">
              <Icon icon={Camera} />{src ? 'Trocar foto' : 'Escolher foto'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ''; }}
              />
            </label>
            {src && (
              <button type="button" onClick={onRemove} className="inline-flex h-8 items-center gap-2 rounded-control px-3 text-sm font-medium text-fg-2 hover:bg-surface-2 hover:text-danger-text">
                <Icon icon={Delete} />Remover
              </button>
            )}
          </div>
        </div>
      </div>
      {error && <p className="text-sm text-danger-text">{error}</p>}
    </div>
  );
}

/** Painel de filtros: edita uma cópia e só aplica ao confirmar, para não refazer a busca a cada tecla. */
function FilterPanel({ value, cats, onApply }: { value: Filters; cats: Category[]; onApply: (f: Filters) => void }) {
  const [f, setF] = useState<Filters>(value);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggleCat = (id: string, on: boolean) => set('categories', on ? [...f.categories, id] : f.categories.filter((c) => c !== id));
  return (
    <form onSubmit={(e) => { e.preventDefault(); onApply(f); }} className="contents">
      <SheetHeader>
        <SheetTitle>Filtros</SheetTitle>
        <SheetDescription>Combine quantos quiser. A situação (no app, pausados…) fica nos botões acima da tabela.</SheetDescription>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-6">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Categorias</legend>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {cats.map((c) => (
              <label key={c.id} className="flex h-8 cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={f.categories.includes(c.id)} onCheckedChange={(on) => toggleCat(c.id, !!on)} />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Preço (R$)</legend>
          <div className="grid grid-cols-2 gap-3">
            <Input inputMode="numeric" aria-label="Preço mínimo" placeholder="De" value={f.priceMin} onChange={(e) => set('priceMin', maskMoney(e.target.value))} className="tabular-nums" />
            <Input inputMode="numeric" aria-label="Preço máximo" placeholder="Até" value={f.priceMax} onChange={(e) => set('priceMax', maskMoney(e.target.value))} className="tabular-nums" />
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Estoque (unidades)</legend>
          <div className="grid grid-cols-2 gap-3">
            <Input inputMode="numeric" aria-label="Estoque mínimo" placeholder="De" value={f.stockMin} onChange={(e) => set('stockMin', maskInt(e.target.value))} className="tabular-nums" />
            <Input inputMode="numeric" aria-label="Estoque máximo" placeholder="Até" value={f.stockMax} onChange={(e) => set('stockMax', maskInt(e.target.value))} className="tabular-nums" />
          </div>
        </fieldset>
        <div className="flex flex-col gap-2">
          <span id="f-img" className="text-sm font-medium">Foto</span>
          <Segmented aria-labelledby="f-img" value={f.image} onValueChange={(v) => set('image', v as Filters['image'])} fill>
            <SegmentedItem value="all">Todos</SegmentedItem>
            <SegmentedItem value="with">Com foto</SegmentedItem>
            <SegmentedItem value="without">Sem foto</SegmentedItem>
          </Segmented>
        </div>
        <div className="flex flex-col gap-2">
          <span id="f-upd" className="text-sm font-medium">Alterados</span>
          <Segmented aria-labelledby="f-upd" value={f.updated} onValueChange={(v) => set('updated', v as Filters['updated'])} fill>
            <SegmentedItem value="any">Sempre</SegmentedItem>
            <SegmentedItem value="1">Hoje</SegmentedItem>
            <SegmentedItem value="7">7 dias</SegmentedItem>
            <SegmentedItem value="30">30 dias</SegmentedItem>
          </Segmented>
        </div>
      </SheetBody>
      <SheetFooter>
        <Button type="button" variant="outline" size="lg" onClick={() => setF(NO_FILTERS)}>Limpar</Button>
        <Button type="submit" size="lg" className="flex-1">Ver produtos</Button>
      </SheetFooter>
    </form>
  );
}
