// As cores da pipeline (lib/pontos.ts e lib/entrega.ts). Cada fonte de dados tem a sua, e ela acompanha a célula até o fim.
// O site alterna partes escuras e claras (.claro, no global.css), e uma célula pode estar em cima de qualquer uma: a cor
// certa depende da altura dela na tela.
import { comeco } from './bordas';

type Tinta = { dado: string[]; destaque: string; apoio: string; titulo: string };

const ler = (el: Element): Tinta => {
  const e = getComputedStyle(el), v = (n: string) => e.getPropertyValue(n).trim();
  return { dado: [0, 1, 2, 3].map((i) => v(`--dado-${i}`)), destaque: v('--color-latao'), apoio: v('--color-muted'), titulo: v('--color-heading') };
};

export function lerCores() {
  const claros = [...document.querySelectorAll('.claro')];
  const escura = ler(document.documentElement), clara = claros[0] ? ler(claros[0]) : escura;
  let faixas: [number, number][] = []; // as partes claras, contando as bordas de células
  return {
    // onde as partes claras estão agora: uma vez por quadro
    atualizar() {
      faixas = claros.map((c) => {
        const r = c.getBoundingClientRect();
        return [comeco(r.top), comeco(r.bottom)];
      });
    },
    em: (y: number) => (faixas.some(([a, b]) => y > a && y < b) ? clara : escura),
  };
}
