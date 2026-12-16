import ImageLabeling from '@react-native-ml-kit/image-labeling';
import TextRecognition from '@react-native-ml-kit/text-recognition';

/**
 * Busca por foto, toda feita no próprio celular (ML Kit no aparelho, grátis e sem internet):
 * 1. classifica o objeto da foto (martelo, balde, lâmpada…), em inglês;
 * 2. lê o texto da embalagem (marca, nome, medida);
 * 3. traduz tudo em termos de busca do catálogo. A foto não sai do aparelho.
 * Mesmo dicionário do app SwiftUI (que usa o Vision da Apple).
 */
export type Reading = { labels: string[]; words: string[] };

export async function readPhoto(uri: string): Promise<Reading> {
  const [labels, text] = await Promise.all([
    ImageLabeling.label(uri).catch(() => []),
    TextRecognition.recognize(uri).catch(() => ({ text: '', blocks: [] })),
  ]);
  const seen = new Set<string>();
  const words: string[] = [];
  for (const word of text.text.split(/[^A-Za-zÀ-ÿ]+/)) {
    const lower = word.toLowerCase();
    if (lower.length >= 4 && !stopWords.has(lower) && !seen.has(lower)) {
      seen.add(lower);
      words.push(lower);
    }
  }
  return {
    labels: labels
      .filter((l) => l.confidence >= 0.08)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 15)
      .map((l) => l.text.toLowerCase()),
    words,
  };
}

/** Rótulo (inglês) → termos de busca em português. Basta o rótulo conter a chave. */
export function termsForLabel(label: string): string[] {
  return dictionary.find(([key]) => label.includes(key))?.[1] ?? [];
}

const dictionary: [string, string[]][] = [
  ['screwdriver', ['chave de fenda', 'chave']],
  ['hammer', ['martelo']],
  ['wrench', ['chave inglesa', 'chave']],
  ['pliers', ['alicate']],
  ['drill', ['furadeira', 'broca']],
  ['saw', ['serrote', 'serra']],
  ['tape measure', ['trena']],
  ['ruler', ['trena', 'régua']],
  ['level', ['nível']],
  ['ladder', ['escada']],
  ['bucket', ['balde']],
  ['paintbrush', ['pincel', 'tinta']],
  ['brush', ['pincel', 'escova']],
  ['roller', ['rolo', 'tinta']],
  ['paint', ['tinta']],
  ['light bulb', ['lâmpada']],
  ['bulb', ['lâmpada']],
  ['lamp', ['lâmpada']],
  ['flashlight', ['lanterna']],
  ['battery', ['pilha']],
  ['faucet', ['torneira']],
  ['sink', ['torneira', 'sifão']],
  ['shower', ['chuveiro']],
  ['toilet', ['vaso', 'assento']],
  ['pipe', ['cano', 'tubo']],
  ['hose', ['mangueira']],
  ['cable', ['fio', 'cabo']],
  ['wire', ['fio']],
  ['extension cord', ['extensão']],
  ['plug', ['tomada', 'plugue']],
  ['outlet', ['tomada']],
  ['switch', ['interruptor']],
  ['screw', ['parafuso']],
  ['nail', ['prego']],
  ['bolt', ['parafuso', 'porca']],
  ['nut', ['porca']],
  ['hinge', ['dobradiça']],
  ['padlock', ['cadeado']],
  ['lock', ['fechadura', 'cadeado']],
  ['tape', ['fita']],
  ['tap', ['torneira']],
  ['glue', ['cola']],
  ['adhesive', ['cola']],
  ['glove', ['luva']],
  ['goggles', ['óculos']],
  ['helmet', ['capacete']],
  ['mask', ['máscara']],
  ['shovel', ['pá']],
  ['rake', ['rastelo', 'ancinho']],
  ['watering can', ['regador']],
  ['flowerpot', ['vaso']],
  ['pot', ['vaso']],
  ['plant', ['vaso', 'terra', 'adubo']],
  ['flower', ['vaso', 'adubo']],
  ['soil', ['terra', 'adubo']],
  ['grass', ['semente', 'grama']],
  ['broom', ['vassoura']],
  ['mop', ['rodo', 'esfregão']],
  ['sponge', ['esponja']],
  ['brick', ['tijolo', 'bloco']],
  ['cement', ['cimento', 'argamassa']],
  ['concrete', ['cimento', 'concreto']],
  ['tile', ['piso', 'rejunte']],
  ['sand', ['areia']],
  ['wood', ['madeira']],
  ['lumber', ['madeira']],
  ['sandpaper', ['lixa']],
  ['door', ['fechadura', 'dobradiça']],
  ['window', ['vedação', 'silicone']],
  ['tool', ['ferramenta']],
];

/** Palavras comuns de embalagem que não ajudam a achar o produto. */
const stopWords = new Set(['para', 'com', 'uso', 'cada', 'contém', 'contem', 'peso', 'líquido', 'liquido', 'indústria', 'industria', 'brasileira', 'brasil', 'made', 'china', 'lote', 'validade', 'fabricação', 'fabricacao', 'cuidado', 'atenção', 'atencao', 'manter', 'alcance', 'crianças', 'criancas', 'modo', 'produto', 'marca', 'registrada', 'www', 'http', 'https', 'sac', 'cnpj', 'ltda', 'this', 'with', 'from', 'the', 'and']);
