export type Category = {
  id: string;
  name: string;
  image: number;
};

/** As 9 categorias do app com ícone 3D (mesmos ids do backend e do app SwiftUI). */
export const categories: Category[] = [
  { id: 'ferramentas', name: 'Ferramentas', image: require('../../assets/categorias/ferramentas.png') },
  { id: 'eletrica', name: 'Elétrica', image: require('../../assets/categorias/eletrica.png') },
  { id: 'hidraulica', name: 'Hidráulica', image: require('../../assets/categorias/hidraulica.png') },
  { id: 'tintas', name: 'Tintas', image: require('../../assets/categorias/tintas.png') },
  { id: 'ferragens', name: 'Ferragens', image: require('../../assets/categorias/ferragens.png') },
  { id: 'iluminacao', name: 'Iluminação', image: require('../../assets/categorias/iluminacao.png') },
  { id: 'casa', name: 'Casa e Construção', image: require('../../assets/categorias/casa.png') },
  { id: 'utilidades', name: 'Utilidades', image: require('../../assets/categorias/utilidades.png') },
  { id: 'jardim', name: 'Jardim', image: require('../../assets/categorias/jardim.png') },
];

const images: Record<string, number> = Object.fromEntries(categories.map((c) => [c.id, c.image]));

/** Ícone 3D da categoria vinda da API (undefined se for uma categoria nova sem ícone). */
export function categoryImage(id: string): number | undefined {
  return images[id];
}
