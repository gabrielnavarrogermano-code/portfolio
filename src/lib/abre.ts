// Abre as peças das seções conforme a rolagem (estilos no global.css, "O molde das seções").
// Uma linha imaginária fica a 62% da altura da tela (e desce até o pé dela no fim da página, para alcançar o que
// está lá embaixo). Quando ela passa pelo título, a seção abre (.aberta); passando por um [data-abre], ele aparece
// (.aberto); passando por um ponto da linha do tempo [data-no], ele acende (.aceso). Se a pessoa volta, fecha.
// - Com movimento reduzido, tudo já aparece (o CSS só esconde com html.abre-js).

type Secao = {
  el: HTMLElement;
  titulo: HTMLElement | null;
  abre: HTMLElement[];
  nos: HTMLElement[];
  m: { titulo: number; abre: number[]; nos: number[] } | null;
};

const LINHA = 0.62;
const faixa = (v: number, a: number, b: number) => (b <= a ? (v >= b ? 1 : 0) : Math.min(1, Math.max(0, (v - a) / (b - a))));

let parar: (() => void) | undefined;

export function iniciarAbertura() {
  parar?.();
  const root = document.documentElement;
  const els = [...document.querySelectorAll<HTMLElement>('[data-secao]')];
  if (!els.length || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.remove('abre-js');
    return;
  }

  const controller = new AbortController();
  const { signal } = controller;
  const secoes: Secao[] = els.map((el) => ({
    el,
    titulo: el.querySelector('.secao-titulo'),
    abre: [...el.querySelectorAll<HTMLElement>('[data-abre]')],
    nos: [...el.querySelectorAll<HTMLElement>('[data-no]')],
    m: null,
  }));

  let vh = innerHeight, quadro = 0;
  const topo = (e: HTMLElement) => e.getBoundingClientRect().top + scrollY;

  const medir = () => {
    vh = innerHeight;
    for (const s of secoes) {
      s.m = { titulo: s.titulo ? topo(s.titulo) : topo(s.el), abre: s.abre.map(topo), nos: s.nos.map(topo) };
    }
    pedir();
  };

  const pedir = () => {
    if (!quadro) quadro = requestAnimationFrame(aplicar);
  };

  const aplicar = () => {
    quadro = 0;
    const max = root.scrollHeight - vh;
    const frac = LINHA + (0.92 - LINHA) * faixa(scrollY, max - vh * 0.5, max);
    const linha = scrollY + vh * frac;
    for (const s of secoes) {
      const m = s.m;
      if (!m) continue;
      s.el.classList.toggle('aberta', linha > m.titulo - 40);
      s.abre.forEach((e, k) => e.classList.toggle('aberto', linha > m.abre[k] + 20));
      s.nos.forEach((e, k) => e.classList.toggle('aceso', linha > m.nos[k] + 6));
    }
  };

  root.classList.add('abre-js');
  medir();
  // as alturas mudam quando as fontes e as imagens chegam: mede de novo
  document.fonts?.ready.then(medir);
  const ro = new ResizeObserver(() => medir());
  ro.observe(document.body);
  addEventListener('scroll', pedir, { passive: true, signal });
  // No celular, a barra de endereço some/volta ao rolar e dispara resize só com a altura mudando: aí basta atualizar
  // a altura da tela (medir a página no meio da rolagem trava). Mudanças reais de layout chegam pelo ResizeObserver.
  let largura = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === largura) { vh = innerHeight; pedir(); return; }
    largura = innerWidth;
    medir();
  }, { signal });

  parar = () => {
    controller.abort();
    ro.disconnect();
    cancelAnimationFrame(quadro);
    root.classList.remove('abre-js');
  };
}
