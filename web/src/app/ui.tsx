// Peças pequenas do portal montadas só com tokens e componentes do Lime.
import { memo } from 'react';
import { Icon, Image as ImageIcon } from '@/components/lime/icon';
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
