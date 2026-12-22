// O campo de pontos (components/Fluxo.astro): os dados em movimento, ligados à rolagem.
// 1. "Chegam de formas diferentes": anéis, traços, cruzes e pontos soltos, à deriva.
// 2. "Junto tudo numa base só": todos viram o mesmo ponto e correm num fluxo que se estreita no meio.
// 3. "Filtrar sozinhos": o fluxo se deposita em colunas e forma um gráfico; o mouse (ou o toque) escolhe uma semana.
// 4. A passagem para o projeto: o gráfico se desfaz, e um ponto para cada conta continua até virar o registro dela
//    (lib/contas.ts, pela "ponte").
// O avanço segue a posição das frases, então a rolagem é sempre a do navegador. Os números do gráfico são ilustrativos.
// Com movimento reduzido, só o gráfico pronto aparece, parado.
import { ponte } from './contas';

const COLUNAS = 48;
const PONTOS = 1900;
const FUNDO = '#9db0da';

const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const curva = (t: number) => t * t * (3 - 2 * t);

// Sorteio com semente fixa: o desenho é sempre o mesmo
let semente = 9;
const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const espalha = () => (sorteio() + sorteio() + sorteio() - 1.5) / 1.5;

// A altura de cada coluna do gráfico: uma série com ondas e um pico
const pesos = Array.from({ length: COLUNAS }, (_, i) => {
  const t = i / (COLUNAS - 1);
  return 0.3 + 0.2 * Math.sin(t * 5.2 + 0.6) + 0.34 * Math.exp(-((t - 0.68) ** 2) / 0.006) + 0.12 * t + 0.05 * Math.sin(i * 2.3);
});
const soma = pesos.reduce((a, b) => a + b);
const contagem = pesos.map((v) => Math.round((v / soma) * PONTOS));
const topo = Math.max(...contagem);
const pico = contagem.indexOf(topo);

const NUVENS = [[0.18, 0.28], [0.78, 0.24], [0.52, 0.62], [0.9, 0.72], [0.35, 0.84]];
const pontos = contagem.flatMap((n, coluna) =>
  Array.from({ length: n }, (_, altura) => {
    const [cx, cy] = NUVENS[Math.floor(sorteio() * NUVENS.length)];
    return {
      coluna, altura,
      x: cx + espalha() * 0.34, y: cy + espalha() * 0.3, // solto
      forma: Math.floor(sorteio() * 4), tamanho: 0.7 + sorteio() * 1.5, giro: sorteio() * 3.14,
      fase: sorteio() * 6.28, ritmo: 0.6 + sorteio() * 0.8,
      faixa: sorteio() * 2 - 1, inicio: sorteio(), // no fluxo
      vez: sorteio(), brilho: 0.35 + sorteio() * 0.65,
      conta: -1, // qual conta do projeto ele vira (-1 = nenhuma)
    };
  }),
);

// O quanto o fluxo está aberto em cada altura do caminho (0 a 1): largo nas pontas, estreito no meio
const abertura = (u: number) => 0.035 + 0.965 * Math.abs((u - 0.5) / 0.5) ** 1.7;

let parar: (() => void) | undefined;

export function iniciarPontos() {
  parar?.();
  parar = undefined;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-pontos]');
  const cena = document.querySelector<HTMLElement>('[data-cena]');
  const g = canvas?.getContext('2d');
  if (!canvas || !cena || !g) return;
  const falas = [...cena.querySelectorAll<HTMLElement>('[data-fala]')];
  const palco = document.querySelector<HTMLElement>('[data-palco]');
  const rotulo = canvas.dataset.rotulo ?? '';
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NEON = getComputedStyle(document.documentElement).getPropertyValue('--color-latao').trim();
  const fonte = getComputedStyle(document.body).fontFamily;

  // Um ponto para cada conta do projeto, tirados de todo o gráfico
  const contas = parado ? 0 : ponte.alvos().length;
  pontos.forEach((q) => (q.conta = -1));
  for (let i = 0; i < contas; i++) pontos[Math.floor(((i + 0.5) * pontos.length) / contas)].conta = i;

  let L = 0, A = 0, largo = false, fimTexto = 0;
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    L = canvas.clientWidth;
    A = canvas.clientHeight;
    largo = innerWidth >= 896;
    canvas.width = L * d;
    canvas.height = A * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    const r = falas[0].getBoundingClientRect();
    fimTexto = r.left + r.width * 0.95; // no computador, o fluxo e o gráfico começam depois das frases
  };
  // A área do gráfico
  const area = () =>
    largo
      ? { x0: fimTexto + 24, x1: L - Math.max(24, (L - 1408) / 2 + 64), y0: A * 0.2, y1: A * 0.8 }
      : { x0: 22, x1: L - 22, y0: A * 0.14, y1: A * 0.5 };

  let p = 0; // o avanço das três frases, de 0 a 1
  let escolhida = -1; // a coluna que a pessoa filtrou
  const alvo = () => {
    if (parado) return 1;
    const linha = innerHeight * (largo ? 0.5 : 0.72);
    const [a, b, c] = falas.map((f) => {
      const r = f.getBoundingClientRect();
      return r.top + r.height / 2 - linha;
    });
    if (a > 0) return 0.08;
    if (b > 0) return 0.08 + 0.46 * entre(-a, 0, b - a);
    return 0.54 + 0.46 * entre(-b, 0, (c - b) * 0.94);
  };
  // A passagem para o projeto: quanto a cena já saiu (em px) e o avanço até o palco das contas chegar
  const passagem = () => {
    const saiu = innerHeight * (largo ? 1 : 0.88) - cena.getBoundingClientRect().bottom;
    const falta = palco ? palco.getBoundingClientRect().top - innerHeight * 0.38 : -1;
    return { saiu, b: saiu <= 0 ? 0 : falta <= 0 ? 1 : saiu / (saiu + falta) };
  };

  const desenhar = (tempo: number, saiu: number, b: number) => {
    g.clearRect(0, 0, L, A);
    const { x0, x1, y0, y1 } = area();
    const largura = (x1 - x0) / COLUNAS, passo = Math.min((y1 - y0) / topo, largura * 0.95);
    const raio = Math.min(largura, passo * 1.3) * 0.36;
    const t1 = entre(p, 0.2, 0.46), t2 = entre(p, 0.62, 0.9), s = tempo / 1000;
    const alvos = b > 0 && contas ? ponte.alvos() : [];
    const acima = canvas.getBoundingClientRect().top;
    const chegada = entre(b, 0.84, 1);
    const inicioFluxo = largo ? fimTexto : -L * 0.05, larguraFluxo = largo ? L * 1.04 - inicioFluxo : L * 1.1;

    for (const q of pontos) {
      const e1 = curva(entre(t1, q.vez * 0.45, 0.55 + q.vez * 0.45));
      const ordem = (q.coluna / COLUNAS) * 0.45;
      const e2 = curva(entre(t2, ordem, 0.55 + ordem));

      let x = 0, y = 0, inclina = 0, ab = 1;
      if (e2 < 1) {
        const sx = q.x * L + Math.sin(s * 0.25 * q.ritmo + q.fase) * 16;
        const sy = q.y * A * (largo ? 1 : 0.62) + Math.cos(s * 0.21 * q.ritmo + q.fase) * 14;
        const u = (q.inicio + s * 0.035 * q.ritmo) % 1;
        ab = abertura(u);
        const meia = (y1 - y0) * 0.56;
        inclina = (q.faixa * (ab - abertura(u - 0.02)) * meia) / (larguraFluxo * 0.02);
        x = sx + (inicioFluxo + u * larguraFluxo - sx) * e1;
        y = sy + ((y0 + y1) / 2 + q.faixa * ab * meia - sy) * e1;
      }
      const gx = x0 + (q.coluna + 0.5) * largura, gy = y1 - (q.altura + 0.5) * passo;
      x += (gx - x) * e2;
      y += (gy - y) * e2;

      const destaque = q.coluna === (escolhida >= 0 ? escolhida : pico);
      let cor = (e2 > 0.6 && destaque) || (e1 * (1 - e2) > 0.5 && q.vez > 0.93) ? NEON : FUNDO;
      let opaco = q.brilho * (1 - e1) + e1 * (0.45 + 0.55 * q.brilho);
      opaco += (1 - opaco) * e2 * 0.92;
      if (e2 > 0.6 && escolhida >= 0 && !destaque) opaco *= 0.38;
      if (largo && e2 < 1) opaco *= 0.14 + 0.86 * entre(x, fimTexto - L * 0.1, fimTexto + L * 0.05); // atrás das frases, quase some
      if (!largo && e2 < 1) opaco *= 1 - entre(y, A * 0.46, A * 0.56); // no celular, as frases ficam embaixo
      let r = (q.tamanho * (largo ? 1.15 : 0.8) * (1 - e1) + (1.2 + q.vez * 0.7) * e1) * (1 - e2) + raio * e2;

      if (saiu > 0) {
        const alvoConta = q.conta >= 0 ? alvos[q.conta] : undefined;
        if (alvoConta) {
          // vira um registro: desce solto e espera na metade de baixo da tela até o palco das contas chegar
          const e = curva(entre(b, q.vez * 0.2, 0.7 + q.vez * 0.2));
          const espera = A * (0.5 + 0.42 * q.inicio) + Math.sin(s * 0.6 * q.ritmo + q.fase) * 8 * (1 - chegada);
          x += (alvoConta.x - x) * e;
          y += (Math.min(alvoConta.y - acima, espera) - y) * e;
          r += (3.2 - r) * e;
          // enquanto passa por cima dos textos do caminho, fica fraco; acende perto de virar o registro
          const fraco = largo ? 0.55 : 0.2;
          opaco += (fraco + (1 - fraco) * entre(b, 0.68, 0.84) - opaco) * e;
          opaco *= 1 - chegada;
          if (e > 0.3) cor = FUNDO;
        } else {
          const cai = entre(saiu, q.vez * A * 0.14, A * (0.28 + q.vez * 0.14));
          if (cai >= 1) continue;
          y += cai * cai * A * 0.4;
          opaco *= 1 - cai;
        }
      }

      g.globalAlpha = opaco;
      g.fillStyle = g.strokeStyle = cor;
      if (e1 < 0.5 && q.forma) {
        // formas diferentes (anel, traço e cruz), que encolhem até virar o mesmo ponto
        const l = r * 2.6 * (1 - e1 * 2) + r;
        g.lineWidth = 1.2;
        g.beginPath();
        if (q.forma === 1) g.arc(x, y, l * 0.72, 0, 6.3);
        else {
          const cx = Math.cos(q.giro) * l, cy = Math.sin(q.giro) * l;
          g.moveTo(x - cx, y - cy);
          g.lineTo(x + cx, y + cy);
          if (q.forma === 3) {
            g.moveTo(x + cy, y - cx);
            g.lineTo(x - cy, y + cx);
          }
        }
        g.stroke();
        continue;
      }
      // no fluxo, um rastro na direção em que o ponto corre, mais longo onde o caminho aperta
      const rastro = e1 * (1 - e2) ** 2 * (8 + 26 * (1 - ab) * q.ritmo);
      if (rastro > 2) {
        g.globalAlpha = opaco * 0.42;
        g.lineWidth = r * 1.1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - rastro, y - rastro * inclina);
        g.stroke();
        g.globalAlpha = opaco;
      }
      g.beginPath();
      g.arc(x, y, r, 0, 6.3);
      g.fill();
    }

    const pronto = entre(p, 0.9, 0.97) * (1 - entre(saiu, 0, A * 0.14));
    if (pronto > 0) {
      const k = escolhida >= 0 ? escolhida : pico;
      g.globalAlpha = pronto;
      g.strokeStyle = '#4c5f92';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x0, y1 + 6);
      g.lineTo(x1, y1 + 6);
      g.stroke();
      g.fillStyle = NEON;
      g.font = `600 15px ${fonte}`;
      g.textAlign = k > COLUNAS * 0.85 ? 'right' : k < COLUNAS * 0.12 ? 'left' : 'center';
      g.fillText(rotulo.replace('{s}', String(k + 1)).replace('{n}', String(contagem[k])), x0 + (k + 0.5) * largura, y1 - contagem[k] * passo - 14);
    }
    g.globalAlpha = 1;
  };

  let quadro = 0, antes = 0, limpo = true;
  const andar = (agora: number) => {
    const { saiu, b } = passagem();
    const chegada = contas ? entre(b, 0.84, 1) : 1;
    if (chegada !== ponte.chegada) {
      ponte.chegada = chegada;
      ponte.pedir();
    }
    // fora da cena e da passagem, nada roda
    if (canvas.getBoundingClientRect().top > innerHeight || b >= 1 || (!contas && saiu > A)) {
      if (!limpo) g.clearRect(0, 0, L, A);
      limpo = true;
      quadro = antes = 0;
      return;
    }
    const passou = antes ? Math.min(60, agora - antes) : 1000; // ao entrar, começa já no estado certo
    antes = agora;
    p += (alvo() - p) * (1 - Math.exp(-passou / 130));
    limpo = false;
    desenhar(parado ? 0 : agora, saiu, b);
    quadro = requestAnimationFrame(andar);
  };
  const pedir = () => (quadro ||= requestAnimationFrame(andar));

  // O filtro: a coluna embaixo do mouse ou do dedo
  const filtrar = (e: PointerEvent) => {
    if (!quadro || p < 0.88) return;
    const { x0, x1, y0, y1 } = area();
    const y = e.clientY - canvas.getBoundingClientRect().top;
    const k = Math.floor(((e.clientX - x0) / (x1 - x0)) * COLUNAS);
    escolhida = k >= 0 && k < COLUNAS && y > y0 - 60 && y < y1 + 40 ? k : -1;
  };

  const controller = new AbortController();
  const { signal } = controller;
  addEventListener('scroll', pedir, { passive: true, signal });
  addEventListener('pointermove', filtrar, { passive: true, signal });
  addEventListener('pointerdown', filtrar, { passive: true, signal });
  const ro = new ResizeObserver(() => {
    medir();
    pedir();
  });
  medir();
  ro.observe(canvas);
  document.fonts?.ready.then(() => !signal.aborted && medir());
  pedir();

  parar = () => {
    controller.abort();
    ro.disconnect();
    cancelAnimationFrame(quadro);
    ponte.chegada = 1;
  };
}
