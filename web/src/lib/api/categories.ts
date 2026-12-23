import type { Category } from './types';

/** As 9 categorias do app. Fica à parte para o cadastro usar sem baixar o catálogo simulado. */
export const CATEGORIES: Category[] = [
  { id: 'ferramentas', name: 'Ferramentas' },
  { id: 'eletrica', name: 'Elétrica' },
  { id: 'hidraulica', name: 'Hidráulica' },
  { id: 'tintas', name: 'Tintas' },
  { id: 'ferragens', name: 'Ferragens' },
  { id: 'iluminacao', name: 'Iluminação' },
  { id: 'casa', name: 'Casa e Construção' },
  { id: 'utilidades', name: 'Utilidades' },
  { id: 'jardim', name: 'Jardim' },
];
