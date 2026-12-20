// Roteador mínimo sobre a History API. Quatro telas não justificam uma biblioteca de rotas.
import { useSyncExternalStore } from 'react';

const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
window.addEventListener('popstate', emit);

const read = () => location.pathname + location.search;

export function navigate(to: string, replace = false) {
  if (to === read()) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', to);
  emit();
  window.scrollTo(0, 0);
}

export function useLocation() {
  const loc = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), read);
  const [path, query = ''] = loc.split('?');
  return { path, params: new URLSearchParams(query) };
}

/** Links internos sem recarregar a página; Ctrl/Cmd+clique continua abrindo em outra aba. */
export function onLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = e.currentTarget.getAttribute('href');
  if (!href || !href.startsWith('/')) return;
  e.preventDefault();
  navigate(href);
}
