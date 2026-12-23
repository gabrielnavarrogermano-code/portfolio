// A animação do projeto (components/Contas.astro): cada registro solto é uma conta fictícia da simulação.
// - O lugar de cada conta no HTML é o final (na linha do setor dela). O script calcula um lugar espalhado e a leva de um
//   ao outro com transform, então nada muda de tamanho nem empurra a página.
// - No começo, uma moldura (a consulta) vai de conta em conta: cada uma acende e se apaga de novo.
// - No caminho, a célula quebrada some e, junto, o quadrado certo cresce no lugar.
// - O avanço (0 a 1) segue o texto: quando "Depois" chega na altura de leitura, as contas estão organizadas; quando
//   "O erro aparece" chega, só a conta sem setor fica na cor de destaque.
// - A rolagem é a do navegador; só o avanço é amaciado, para a roda do mouse não dar trancos.
// Com movimento reduzido, nada roda: fica o resultado final que já está no HTML.

const SUAVE = 110; // em ms: o tempo para andar uns dois terços do que falta (maior = mais lento)
const SUAVE_CELULAR = 380;

const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const curva = (t: number) => t * t * (3 - 2 * t);
type Cor = [number, number, number];
const mistura = (a: Cor, b: Cor, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Cor;
const rgb = (c: Cor) => `rgb(${c.map(Math.round).join(' ')})`;

// A ligação com o campo de pontos do "Sobre mim" (lib/pontos.ts): onde cada registro espalhado está na tela agora e
// quanto ele já apareceu (0 a 1, quem manda é o ponto que vira o registro). Sem os pontos, fica 1.
export const ponte = {
  chegada: 1,
  alvos: (): { x: number; y: number; erro: boolean; defeito: number; lado: number; giro: number }[] => [],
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
  const SOLTAS = [0, 1, 2, 3].map((i) => cor(`--dado-${i}`)), STD = cor('--color-conta-std'), BASIC = cor('--color-conta-basic'), DESTAQUE = cor('--color-latao');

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
      sorte: 0, tremX: 0, tremY: 0, tamanho: 0, lado: 0, giro: 0, brilho: 0, dx: 0, dy: 0, visto: [-1, -1, -1],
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
    c.brilho = c.erro ? 1 : 0.5 + 0.4 * sorteio();
    c.giro = (sorteio() - 0.5) * 50;
  });

  // Quanto cada conta se desloca do lugar final até o espalhado. offsetLeft/Top não contam o transform
  const medir = () => {
    const lado = contas[0].el.offsetWidth;
    const caixa = linhas[0].parentElement!;
    const largura = caixa.clientWidth, altura = caixa.clientHeight;
    const colunas = largura < 480 ? 4 : largura < 900 ? 5 : 7;
    const cw = largura / colunas, ch = altura / Math.ceil(contas.length / colunas);
    const x0 = caixa.offsetLeft, y0 = caixa.offsetTop;
    const [menor, sobra, tremor] = largura < 480 ? [11, 8, 0.5] : [17, 15, 0.7];
    for (const c of contas) {
      c.lado = menor + c.tamanho * sobra;
      c.registro.style.fontSize = `${c.lado}px`;
    }
    for (const c of contas) {
      const coluna = c.sorte % colunas;
      const meio = c.registro.offsetWidth / 2;
      // a célula nunca passa das bordas; as colunas alternam a altura para não formar fileiras
      const x = Math.min(largura - meio, Math.max(meio, (coluna + 0.5 + c.tremX * tremor) * cw));
      const y = (Math.floor(c.sorte / colunas) + 0.5 + c.tremY * 0.45 + (coluna % 2 ? 0.22 : -0.22)) * ch;
      c.visto = [-1, -1, -1];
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
      // nada mudou nesta conta desde o último quadro
      if (c.visto[0] === t && c.visto[1] === foco && c.visto[2] === ponte.chegada) continue;
      c.visto = [t, foco, ponte.chegada];
      const some = curva(entre(t, 0.12, 0.5)), nasce = entre(t, 0.42, 1);
      c.el.style.transform = t === 1 ? '' : `translate(${c.dx * (1 - t)}px, ${c.dy * (1 - t)}px)`;
      c.registro.style.opacity = String(c.brilho * (1 - some) * ponte.chegada);
      c.registro.style.transform = `rotate(${c.giro * (1 - some)}deg)`;
      c.quadrado.style.transform = `scale(${0.3 + 0.7 * curva(nasce)})`;
      c.quadrado.style.opacity = String(entre(t, 0.42, 0.75) * (c.erro ? 1 : 1 - 0.45 * foco));
      const base = mistura(SOLTAS[Number(c.registro.dataset.defeito)], c.cor, t);
      c.quadrado.style.backgroundColor = rgb(c.erro ? mistura(base, DESTAQUE, foco) : base);
    }
    if (p >= 0.12 && consulta.style.opacity !== '0') consulta.style.opacity = '0';
    setores.forEach((s, i) => {
      const chega = entre(p, 0.34 + i * 0.011, 0.42 + i * 0.011);
      s.el.style.opacity = String(s.erro ? entre(p, 0.72, 0.8) : chega * (1 - 0.35 * foco));
    });
  };

  // A consulta: enquanto a pessoa lê o "Antes", vai de conta em conta, sempre uma só
  const consulta = palco.querySelector<HTMLElement>('[data-consulta]')!;
  let vez = 0, relogio = 0, naTela = false;
  const consultar = () => {
    const pode = naTela && p < 0.12 && ponte.chegada > 0.95;
    contas.forEach((c) => c.registro.classList.remove('vista'));
    consulta.style.opacity = pode ? '1' : '0';
    if (!pode) return;
    vez = (vez + 23) % contas.length; // pula de um canto a outro, sem ordem, como quem procura
    const c = contas[ordem[vez]], meio = c.el.offsetWidth / 2;
    const x = c.el.offsetLeft + c.dx + meio, y = c.el.offsetTop + c.dy + meio;
    consulta.style.transform = `translate(${x}px, ${y}px)`;
    setTimeout(() => p < 0.12 && c.registro.classList.add('vista'), 400);
  };
  const vigia = new IntersectionObserver(([e]) => {
    naTela = e.isIntersecting;
    clearInterval(relogio);
    if (naTela) relogio = window.setInterval(consultar, 900);
    consultar();
  });
  vigia.observe(palco);

  const alvo = () => {
    const largo = innerWidth >= 896, linha = document.documentElement.clientHeight * (largo ? 0.42 : 0.72);
    const [a, b, c] = passos.map((e) => e.getBoundingClientRect().top - linha);
    // no celular, a rolagem só diz em que passo a pessoa está; a organização anda sozinha até ele
    if (!largo) return c <= 0 ? 1 : b <= 0 ? 0.55 : 0;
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
    p += chegou ? falta : falta * (1 - Math.exp(-Math.min(passou, 50) / (innerWidth >= 896 ? SUAVE : SUAVE_CELULAR)));
    pintar();
    antes = chegou ? 0 : agora;
    quadro = chegou ? 0 : requestAnimationFrame(andar);
  };
  const pedir = () => (quadro ||= requestAnimationFrame(andar));
  ponte.pedir = pedir;
  ponte.alvos = () => {
    const r = palco.getBoundingClientRect(), meio = contas[0].el.offsetWidth / 2;
    return contas.map((c) => ({ x: r.left + c.el.offsetLeft + c.dx + meio, y: r.top + c.el.offsetTop + c.dy + meio, erro: c.erro, defeito: Number(c.registro.dataset.defeito), lado: c.lado, giro: (c.giro * Math.PI) / 180 }));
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
    vigia.disconnect();
    clearInterval(relogio);
    ponte.alvos = () => [];
    ponte.pedir = () => {};
  };
}
