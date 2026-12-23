import type { ReactNode } from 'react';
import { BrandLogo } from './Brand';
import { onLinkClick } from './lib/router';

/** Barra do topo das áreas fora do portal: cadastro de loja e equipe. */
export function TopBar({ home = '/', homeLabel = 'Muretta, portal da loja', area, action }: { home?: string; homeLabel?: string; area?: string; action?: ReactNode }) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b border-line px-4 sm:px-6">
      <a href={home} onClick={onLinkClick} aria-label={homeLabel} className="rounded-sm"><BrandLogo className="h-5 w-auto" /></a>
      {area && <span className="text-base text-fg-2">{area}</span>}
      {action && <div className="ms-auto">{action}</div>}
    </header>
  );
}
