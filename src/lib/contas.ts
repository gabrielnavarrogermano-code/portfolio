// A animação do projeto (components/Contas.astro): cada registro solto é uma conta fictícia da simulação.
// - O lugar de cada conta no HTML é o final (na linha do setor dela). O script calcula um lugar espalhado e a leva de um
//   ao outro com transform, então nada muda de tamanho nem empurra a página.
// - No caminho, o texto do registro some e, depois dele, o quadrado cresce no lugar.
// - O avanço (0 a 1) segue o texto: quando "Depois" chega na altura de leitura, as contas estão organizadas; quando
//   "O erro aparece" chega, só a conta sem setor fica na cor de destaque.
// - A rolagem é a do navegador; só o avanço é amaciado, para a roda do mouse não dar trancos.
// Com movimento reduzido, nada roda: fica o resultado final que já está no HTML.

const SUAVE = 110; // em ms: o tempo para andar uns dois terços do que falta (maior = mais lento)

const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const curva = (t: number) => t * t * (3 - 2 * t);
type Cor = [number, number, number];
const mistura = (a: Cor, b: Cor, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Cor;
const rgb = (c: Cor) => `rgb(${c.map(Math.round).join(' ')})`;

// A ligação com o campo de pontos do "Sobre mim" (lib/pontos.ts): onde cada registro espalhado está na tela agora e
// quanto ele já apareceu (0 a 1, quem manda é o ponto que vira o registro). Sem os pontos, fica 1.
export const ponte = {
  chegada: 1,
  alvos: (): { x: number; y: number; erro: boolean }[] => [],
  pedir: () => {},
};

let parar: (() => void) | undefined;

export function iniciarContas() {
  parar?.();
  parar = undefined;
  const raiz = document.querySelector<HTMLElement>('[data-contas]');
  const palco = raiz?.querySelector<HTMLElement>('[data-palco]');
  if (!raiz || !palco || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const estilo = getComputedStyle(document.documentElement);
  const cor = (nome: string): Cor => {
    const n = parseInt(estilo.getPropertyValue(nome).trim().slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  const SOLTA = cor('--color-conta'), STD = cor('--color-conta-std'), BASIC = cor('--color-conta-basic'), DESTAQUE = cor('--color-latao');

  const passos = [...raiz.querySelectorAll<HTMLElement>('[data-passo]')];
  const linhas = [...palco.querySelectorAll<HTMLElement>('.linha')];
  const setores = linhas.map((l) => ({ el: l.querySelector<HTMLElement>('[data-setor]')!, erro: l.classList.contains('erro') }));
  const contas = linhas.flatMap((l, linha) =>
    [...l.querySelectorAll<HTMLElement>('[data-conta]')].map((el, coluna) => ({
      el, linha, coluna,
      quadrado: el.querySelector<HTMLElement>('.quadrado')!,
      registro: el.querySelector<HTMLElement>('.registro')!,
      erro: l.classList.contains('erro'),
      cor: el.classList.contains('basic') ? BASIC : STD,
      sorte: 0, tremX: 0, tremY: 0, tamanho: 0, brilho: 0, dx: 0, dy: 0,
    })),
  );

  // Sorteio com semente fixa: o espalhado é sempre o mesmo
  let semente = 7;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const ordem = contas.map((_, i) => i);
  for (let i = ordem.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }
  contas.forEach((c, i) => {
    c.sorte = ordem[i];
    c.tremX = sorteio() - 0.5;
    c.tremY = sorteio() - 0.5;
    c.tamanho = sorteio() ** 2; // poucos grandes, muitos pequenos
    c.brilho = c.erro ? 1 : 0.45 + 0.55 * sorteio();
    c.registro.style.fontWeight = c.tamanho > 0.36 ? '300' : '500';
  });

  // Quanto cada conta se desloca do lugar final até o espalhado. offsetLeft/Top não contam o transform
  const medir = () => {
    const lado = contas[0].el.offsetWidth;
    const caixa = linhas[0].parentElement!;
    const largura = caixa.clientWidth, altura = caixa.clientHeight;
    const colunas = largura < 480 ? 4 : largura < 900 ? 5 : 7;
    const cw = largura / colunas, ch = altura / Math.ceil(contas.length / colunas);
    const x0 = caixa.offsetLeft, y0 = caixa.offsetTop;
    const [menor, sobra, tremor] = largura < 480 ? [10.5, 4, 0.12] : [13, 11, 0.34];
    const tamanhos = contas.map((c) => menor + c.tamanho * sobra);
    contas.forEach((c, i) => (c.registro.style.fontSize = `${tamanhos[i]}px`));
    // texto mais largo que a coluna encolhe até caber, para não atropelar o vizinho
    const larguras = contas.map((c) => c.registro.offsetWidth);
    contas.forEach((c, i) => {
      if (larguras[i] > cw * 0.92) c.registro.style.fontSize = `${(tamanhos[i] * cw * 0.92) / larguras[i]}px`;
    });
    for (const c of contas) {
      const coluna = c.sorte % colunas;
      const meio = c.registro.offsetWidth / 2;
      // o texto nunca passa das bordas; as colunas alternam a altura para não formar fileiras
      const x = Math.min(largura - meio, Math.max(meio, (coluna + 0.5 + c.tremX * tremor) * cw));
      const y = (Math.floor(c.sorte / colunas) + 0.5 + c.tremY * 0.45 + (coluna % 2 ? 0.22 : -0.22)) * ch;
      c.dx = x0 + x - lado / 2 - c.el.offsetLeft;
      c.dy = y0 + y - lado / 2 - c.el.offsetTop;
    }
  };

  let p = 0;
  const pintar = () => {
    const foco = curva(entre(p, 0.74, 0.84));
    for (const c of contas) {
      const inicio = 0.07 + c.linha * 0.011;
      const t = curva(entre(p, inicio, inicio + 0.3 + c.coluna * 0.005));
      const some = curva(entre(t, 0.12, 0.5)), nasce = entre(t, 0.42, 1);
      c.el.style.transform = t === 1 ? '' : `translate(${c.dx * (1 - t)}px, ${c.dy * (1 - t)}px)`;
      c.registro.style.opacity = String(c.brilho * (1 - some) * ponte.chegada);
      c.registro.style.transform = `scale(${1 - 0.35 * some})`;
      c.quadrado.style.transform = `scale(${0.3 + 0.7 * curva(nasce)})`;
      c.quadrado.style.opacity = String(entre(t, 0.42, 0.75) * (c.erro ? 1 : 1 - 0.45 * foco));
      const base = mistura(SOLTA, c.cor, t);
      c.quadrado.style.backgroundColor = rgb(c.erro ? mistura(base, DESTAQUE, foco) : base);
    }
    setores.forEach((s, i) => {
      const chega = entre(p, 0.34 + i * 0.011, 0.42 + i * 0.011);
      s.el.style.opacity = String(s.erro ? entre(p, 0.72, 0.8) : chega * (1 - 0.35 * foco));
    });
  };

  const alvo = () => {
    const linha = innerHeight * (innerWidth >= 896 ? 0.42 : 0.6);
    const [a, b, c] = passos.map((e) => e.getBoundingClientRect().top - linha);
    if (a > 0) return 0;
    if (b > 0) return 0.05 + 0.5 * entre(-a, 0, b - a);
    return 0.55 + 0.45 * entre(-b, 0, c - b);
  };

  let quadro = 0, antes = 0;
  const andar = (agora: number) => {
    // pelo tempo, e não por quadro: o ritmo é o mesmo em monitores de 60 ou 144 Hz
    const passou = antes ? agora - antes : 16;
    const falta = alvo() - p;
    const chegou = Math.abs(falta) < 0.0005;
    p += chegou ? falta : falta * (1 - Math.exp(-passou / SUAVE));
    pintar();
    antes = chegou ? 0 : agora;
    quadro = chegou ? 0 : requestAnimationFrame(andar);
  };
  const pedir = () => (quadro ||= requestAnimationFrame(andar));
  ponte.pedir = pedir;
  ponte.alvos = () => {
    const r = palco.getBoundingClientRect(), meio = contas[0].el.offsetWidth / 2;
    return contas.map((c) => ({ x: r.left + c.el.offsetLeft + c.dx + meio, y: r.top + c.el.offsetTop + c.dy + meio, erro: c.erro }));
  };

  const controller = new AbortController();
  addEventListener('scroll', pedir, { passive: true, signal: controller.signal });
  const ro = new ResizeObserver(() => {
    medir();
    pintar();
    pedir();
  });
  palco.classList.add('animando');
  medir();
  p = alvo(); // quem abre a página já no meio vê o estado certo, sem correr atrás
  pintar();
  ro.observe(palco);
  // a largura dos textos muda quando a fonte chega
  document.fonts?.ready.then(() => {
    if (controller.signal.aborted) return;
    medir();
    pintar();
  });

  parar = () => {
    controller.abort();
    ro.disconnect();
    cancelAnimationFrame(quadro);
    ponte.alvos = () => [];
    ponte.pedir = () => {};
  };
}
