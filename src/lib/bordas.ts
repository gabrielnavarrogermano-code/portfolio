// A borda de cima de cada parte do site: em vez de uma linha, células que se encaixam conforme a parte sobe na tela.
// No começo são poucas e soltas; quando a parte chega perto do meio da tela, a faixa está completa e a borda fica reta.
// Com movimento reduzido, a faixa já aparece completa.
const LINHAS = 5;

const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
// um número fixo para cada célula, sempre o mesmo
const sorte = (c: number, l: number) => {
  const n = Math.sin(c * 127.1 + l * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const celula = () => {
  const largura = document.documentElement.clientWidth;
  return largura / Math.round(largura / (innerWidth >= 896 ? 24 : 17));
};
const parado = matchMedia('(prefers-reduced-motion: reduce)');
const avanco = (topo: number) => {
  const alto = document.documentElement.clientHeight; // não muda quando a barra do navegador do celular encolhe
  return parado.matches ? 1 : entre(alto - topo, 0, alto * 0.62);
};

// Onde a cor de uma parte já começa, contando as células da borda dela (usado pela barra e pelas cores dos dados)
export const comeco = (topo: number) => topo - LINHAS * celula() * avanco(topo);

let parar: (() => void) | undefined;

export function iniciarBordas() {
  parar?.();
  parar = undefined;
  const partes = [...document.querySelectorAll<HTMLElement>(matchMedia('(min-width: 56rem)').matches ? '[data-corpo], .folha' : '.folha')].map((el) => {
    const tela = document.createElement('canvas');
    tela.className = 'borda';
    tela.setAttribute('aria-hidden', 'true');
    el.prepend(tela);
    return { el, tela, g: tela.getContext('2d')!, cor: getComputedStyle(el).backgroundColor, feito: -1 };
  });
  if (!partes.length) return;

  let lado = 0, colunas = 0;
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    lado = celula();
    colunas = Math.round(document.documentElement.clientWidth / lado);
    for (const p of partes) {
      p.tela.style.height = `${Math.ceil(LINHAS * lado)}px`;
      p.tela.width = Math.round(colunas * lado * d);
      p.tela.height = Math.ceil(LINHAS * lado) * d;
      p.g.setTransform(d, 0, 0, d, 0, 0);
      p.feito = -1;
    }
  };

  const pintar = () => {
    for (const p of partes) {
      const v = avanco(p.el.getBoundingClientRect().top);
      if (v === p.feito) continue;
      p.feito = v;
      p.g.clearRect(0, 0, colunas * lado, LINHAS * lado);
      p.g.fillStyle = p.cor;
      for (let l = 0; l < LINHAS; l++) {
        for (let c = 0; c < colunas; c++) {
          // as linhas de baixo se completam antes das de cima
          const vez = ((l + sorte(c, l) * 2.4) / (LINHAS + 1.4)) * 0.86 + 0.02;
          const k = entre(v, vez, vez + 0.12);
          if (!k) continue;
          if (k === 1) {
            // completa: em pixels inteiros, para não sobrar um risco entre uma célula e outra
            const x = Math.floor(c * lado), y = Math.floor((LINHAS - 1 - l) * lado);
            p.g.fillRect(x, y, Math.ceil((c + 1) * lado) - x, Math.ceil((LINHAS - l) * lado) - y);
            continue;
          }
          const t = lado * (0.25 + 0.65 * k), folga = (lado - t) / 2;
          p.g.fillRect(c * lado + folga, (LINHAS - 1 - l) * lado + folga, t, t);
        }
      }
    }
  };

  let quadro = 0;
  const pedir = () => (quadro ||= requestAnimationFrame(() => {
    quadro = 0;
    pintar();
  }));
  const controller = new AbortController();
  addEventListener('scroll', pedir, { passive: true, signal: controller.signal });
  const ro = new ResizeObserver(() => {
    medir();
    pintar();
  });
  ro.observe(document.documentElement);
  medir();
  pintar();

  parar = () => {
    controller.abort();
    ro.disconnect();
    cancelAnimationFrame(quadro);
    partes.forEach((p) => p.tela.remove());
  };
}
