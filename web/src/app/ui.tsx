// Peças pequenas do portal montadas só com tokens e componentes do Lime.
import { memo } from 'react';
import { ArrowDown, ArrowUp, ChevronSort, Icon, Image as ImageIcon } from '@/components/lime/icon';
import { cn } from '@/lib/lime/utils';

/** Foto do produto: carrega só quando aparece na tela e não trava a rolagem ao decodificar. */
export const ProductThumb = memo(function ProductThumb({ src, size = 40, className }: { src: string | null; size?: 32 | 40 | 56 | 96; className?: string }) {
  const box = { 32: 'size-8', 40: 'size-10', 56: 'size-14', 96: 'size-24' }[size];
  if (!src) {
    return (
      <span className={cn(box, 'inline-flex shrink-0 items-center justify-center rounded-md border border-line bg-surface text-fg-3', className)}>
        <Icon icon={ImageIcon} size={size > 40 ? 24 : 16} label="Sem foto" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={cn(box, 'shrink-0 rounded-md border border-line bg-page object-contain', className)}
    />
  );
});

export type SortState<K extends string> = { key: K; dir: 'asc' | 'desc' };

/** Botão de ordenar de um cabeçalho: clique alterna crescente/decrescente; a seta mostra a ordem atual. */
export function SortButton<K extends string>({ label, k, sort, onSort }: { label: string; k: K; sort: SortState<K>; onSort: (s: SortState<K>) => void }) {
  const active = sort.key === k;
  return (
    <button
      type="button"
      onClick={() => onSort({ key: k, dir: active && sort.dir === 'asc' ? 'desc' : 'asc' })}
      className={cn('-mx-1.5 inline-flex h-7 items-center gap-1 rounded-control px-1.5 hover:bg-surface-2 hover:text-fg', active && 'text-fg')}
    >
      {label}
      <Icon icon={active ? (sort.dir === 'asc' ? ArrowUp : ArrowDown) : ChevronSort} size={12} className={active ? 'text-accent-line' : 'opacity-60'} />
    </button>
  );
}

export const ariaSort = <K extends string>(sort: SortState<K>, k: K) => (sort.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');

/** Cabeçalho de coluna (tabela em grade) com o botão de ordenar. */
export function SortHeader<K extends string>({ align = 'start', ...p }: {
  label: string; k: K; sort: SortState<K>; onSort: (s: SortState<K>) => void; align?: 'start' | 'end' | 'center';
}) {
  return (
    <span role="columnheader" aria-sort={ariaSort(p.sort, p.k)} className={cn('flex', align === 'end' && 'justify-end', align === 'center' && 'justify-center')}>
      <SortButton {...p} />
    </span>
  );
}
