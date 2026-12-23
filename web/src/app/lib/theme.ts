// Tema: segue o sistema por padrão, com troca manual guardada no navegador (igual ao app).
import { useSyncExternalStore } from 'react';

export type ThemeChoice = 'system' | 'light' | 'dark';
const mq = window.matchMedia('(prefers-color-scheme: dark)');
let choice: ThemeChoice = (localStorage.getItem('zr_tema') as ThemeChoice) || 'system';
const subs = new Set<() => void>();

function apply() {
  const dark = choice === 'dark' || (choice === 'system' && mq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f0b16' : '#ffffff');
}
apply();
mq.addEventListener('change', apply);

export function setTheme(c: ThemeChoice) {
  choice = c;
  localStorage.setItem('zr_tema', c);
  apply();
  subs.forEach((f) => f());
}
export const useTheme = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => choice);
