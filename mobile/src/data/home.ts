/** Tarefas de casa da seção "Para o seu projeto": cada uma leva à categoria certa. */
export const homeProjects = [
  { id: 'pintar', title: 'Pintar um quarto', subtitle: 'Tinta, rolo, fita e lona', categoryId: 'tintas' },
  { id: 'torneira', title: 'Trocar a torneira', subtitle: 'Torneira, veda-rosca e chave', categoryId: 'hidraulica' },
  { id: 'luminaria', title: 'Instalar luminária', subtitle: 'Lâmpada, fio e fita isolante', categoryId: 'iluminacao' },
  { id: 'quadro', title: 'Pendurar quadros', subtitle: 'Bucha, parafuso e furadeira', categoryId: 'ferragens' },
  { id: 'tomada', title: 'Trocar tomada', subtitle: 'Tomada, espelho e chave de teste', categoryId: 'eletrica' },
  { id: 'jardim', title: 'Cuidar do jardim', subtitle: 'Mangueira, terra e poda', categoryId: 'jardim' },
];

/** Cor do cartão de categoria na Busca e em "Todas" (escura e saturada, texto branco com contraste). */
export function browseColor(id: string): string {
  const colors: Record<string, string> = {
    ferramentas: '#BA2E2E',
    eletrica: '#9E7305',
    hidraulica: '#1A61BF',
    tintas: '#7D3BB8',
    ferragens: '#4D5C6E',
    iluminacao: '#CC610D',
    casa: '#218052',
    utilidades: '#0D7885',
    jardim: '#54781A',
  };
  const fallback = ['#5856D6', '#30B0C7', '#D63A7C', '#8E6B4E'];
  return colors[id] ?? fallback[[...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % fallback.length];
}
