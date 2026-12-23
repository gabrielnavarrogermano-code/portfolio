// Os dados no celular e no tablet (components/Presentation.astro). No computador, uma cena só acompanha a rolagem
// (lib/pontos.ts). Aqui não: o navegador do celular rola a página por conta própria e um desenho preso à rolagem fica
// sempre um passo atrás, aos trancos. Por isso são dois desenhos pequenos, que fazem parte da página e se movem pelo tempo:
// - a pipeline: as células descem pelas quatro correntes, são limpas e se juntam na base, enquanto está à vista;
// - o gráfico: as células soltas se organizam em colunas uma vez, quando aparece, e param. O toque escolhe uma semana.
// Com movimento reduzido, os dois aparecem prontos e parados.
type Lugar = [number, number];

const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const curva = (t: number) => 1 - (1 - t) ** 3;
const sorteador = (semente: number) => () => (semente = (semente * 16807) % 2147483647) / 2147483647;

// Uma célula quebrada: 0 vazia, 1 pela metade, 2 partida, 3 no formato errado. l = o lado
const quebrada = (g: CanvasRenderingContext2D, x: number, y: number, l: number, defeito: number, giro: number) => {
  const c = Math.cos(giro), s = Math.sin(giro);
  // um retângulo com o centro deslocado (dx, dy) do centro da célula, no giro dela
  const caixa = (dx: number, dy: number, w: number, h: number, contorno = false) => {
    const px = x + dx * c - dy * s, py = y + dx * s + dy * c, ax = (w / 2) * c, ay = (w / 2) * s, bx = (-h / 2) * s, by = (h / 2) * c;
    g.beginPath();
    g.moveTo(px - ax - bx, py - ay - by);
    g.lineTo(px + ax - bx, py + ay - by);
    g.lineTo(px + ax + bx, py + ay + by);
    g.lineTo(px - ax + bx, py - ay + by);
    g.closePath();
    contorno ? g.stroke() : g.fill();
  };
  if (defeito < 2) caixa(0, 0, l, l, true);
  if (defeito === 1) caixa(0, l / 4, l, l / 2);
  if (defeito === 2) {
    caixa(-l * 0.34, -l * 0.15, l * 0.42, l);
    caixa(l * 0.34, l * 0.15, l * 0.42, l);
  }
  if (defeito === 3) caixa(0, 0, l * 1.6, l * 0.5);
};

const preparar = (canvas: HTMLCanvasElement) => {
  const g = canvas.getContext('2d')!, e = getComputedStyle(canvas), v = (n: string) => e.getPropertyValue(n).trim();
  const d = Math.min(devicePixelRatio || 1, 2), L = canvas.clientWidth, A = canvas.clientHeight;
  canvas.width = Math.round(L * d);
  canvas.height = Math.round(A * d);
  g.setTransform(d, 0, 0, d, 0, 0);
  g.lineWidth = 1.2;
  g.font = `600 13px ${getComputedStyle(document.body).fontFamily}`;
  return { g, L, A, dado: [0, 1, 2, 3].map((i) => v(`--dado-${i}`)), destaque: v('--color-latao'), apoio: v('--color-muted'), titulo: v('--color-heading') };
};

// ---------- A pipeline ----------
const pipeline = (canvas: HTMLCanvasElement) => {
  const nomes = (canvas.dataset.etapas ?? '').split('|');
  const { g, L, A, dado, destaque, apoio } = preparar(canvas);
  const sorteio = sorteador(11), rotulos = 84;
  const x0 = rotulos + 18, vao = (L - x0 - 60) / 3, meio = x0 + vao * 1.5;
  const yLimpar = A * 0.33, yJuntar = A * 0.62, yBase = A * 0.74, passo = 11, colunas = Math.floor((vao * 3) / passo), linhas = Math.floor((A - yBase - 4) / passo);
  const celulas = Array.from({ length: 330 }, (_, i) => {
    const fonte = i % 4, erro = i % 19 === 0, x = x0 + fonte * vao, dentro = fonte === 1 || fonte === 2;
    const y = dentro ? yJuntar - A * 0.07 : yJuntar, fim = meio + (Math.floor(sorteio() * colunas) - (colunas - 1) / 2) * passo;
    const rota: Lugar[] = erro
      ? [[x, -10], [x, yLimpar + A * 0.09], [L - 8 - sorteio() * 26, yLimpar + A * 0.09], [L - 8 - sorteio() * 26, yLimpar + A * (0.11 + sorteio() * 0.06)]]
      : [[x, -10], [x, y], [meio, y], [meio, yBase], [fim, yBase], [fim, yBase + (1 + Math.floor(sorteio() * linhas)) * passo]];
    const tamanhos = rota.slice(1).map(([a, b], k) => Math.abs(a - rota[k][0]) + Math.abs(b - rota[k][1]));
    return { fonte, erro, rota, tamanhos, total: tamanhos.reduce((a, b) => a + b), inicio: sorteio(), ritmo: 0.85 + sorteio() * 0.3, lado: sorteio() * 2 - 1, giro: (sorteio() - 0.5) * 1.3 };
  });
  return (s: number) => {
    g.clearRect(0, 0, L, A);
    g.fillStyle = apoio;
    g.textAlign = 'left';
    [0.14 * A, yLimpar, yJuntar, yBase + 24].forEach((y, i) => g.fillText(nomes[i], 0, y + 4));
    g.fillStyle = destaque;
    g.textAlign = 'right';
    g.fillText(nomes[4], L, yLimpar + A * 0.24);
    // os canos e os lugares da base, bem fracos; e a peneira da limpeza
    g.strokeStyle = g.fillStyle = apoio;
    g.globalAlpha = 0.28;
    g.beginPath();
    for (let k = 0; k < 4; k++) {
      const x = x0 + k * vao, y = k === 1 || k === 2 ? yJuntar - A * 0.07 : yJuntar;
      g.moveTo(x, yLimpar);
      g.lineTo(x, y);
      g.lineTo(meio, y);
    }
    g.moveTo(meio, yJuntar - A * 0.07);
    g.lineTo(meio, yBase);
    g.stroke();
    for (let c = 0; c < colunas; c++) for (let l = 1; l <= linhas; l++) g.fillRect(meio + (c - (colunas - 1) / 2) * passo - 1, yBase + l * passo - 1, 2, 2);
    g.globalAlpha = 0.6;
    g.beginPath();
    for (let k = 0; k < 4; k++) {
      g.moveTo(x0 + k * vao - 20, yLimpar);
      g.lineTo(x0 + k * vao + 20, yLimpar);
    }
    g.stroke();
    for (const c of celulas) {
      const u = (c.inicio + s * 0.075 * c.ritmo) % 1;
      let d = Math.min(1, u / 0.85) * c.total, k = 0;
      while (k < c.tamanhos.length - 1 && d > c.tamanhos[k]) d -= c.tamanhos[k++];
      const [a, b] = [c.rota[k], c.rota[k + 1]], t = c.tamanhos[k] ? Math.min(1, d / c.tamanhos[k]) : 1;
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      const suja = k === 0 && y < yLimpar;
      g.globalAlpha = 1 - entre(u, 0.94, 1);
      g.fillStyle = g.strokeStyle = c.erro && !suja ? destaque : dado[c.fonte];
      if (suja) quebrada(g, x + c.lado * 15, y, 8, c.erro ? 0 : c.fonte, c.giro);
      else if (c.erro) quebrada(g, x, y + c.lado * 3, 7, 0, c.giro);
      else g.fillRect(x + (k < 4 ? c.lado * 2.2 : 0) - 1.9, y + (k < 4 ? c.lado * 2.2 : 0) - 1.9, 3.8, 3.8);
    }
    g.globalAlpha = 1;
  };
};

// ---------- O gráfico ----------
const DURA = 1.9; // em segundos: o tempo para o gráfico se formar
const grafico = (canvas: HTMLCanvasElement) => {
  const rotulo = canvas.dataset.rotulo ?? '';
  const { g, L, A, dado, destaque, apoio, titulo } = preparar(canvas);
  const sorteio = sorteador(9), COLUNAS = 28, CELULAS = 500, y0 = 30, y1 = A - 8;
  const pesos = Array.from({ length: COLUNAS }, (_, i) => {
    const t = i / (COLUNAS - 1);
    return 0.3 + 0.18 * Math.sin(t * 5.2 + 0.6) + 0.42 * Math.exp(-((t - 0.68) ** 2) / 0.006) + 0.12 * t + 0.05 * Math.sin(i * 2.3);
  });
  const soma = pesos.reduce((a, b) => a + b), contagem = pesos.map((p) => Math.round((p / soma) * CELULAS));
  const topo = Math.max(...contagem), pico = contagem.indexOf(topo), largura = L / COLUNAS, passo = (y1 - y0) / topo;
  const w = largura * 0.68, h = passo * 0.72;
  const celulas = contagem.flatMap((n, coluna) =>
    Array.from({ length: n }, (_, altura) => ({
      coluna, fonte: [0.36, 0.63, 0.84].filter((c) => altura / n >= c).length,
      x: (coluna + 0.5) * largura, y: y1 - (altura + 0.5) * passo,
      sx: sorteio() * L, sy: y0 + sorteio() * (y1 - y0), giro: (sorteio() - 0.5) * 2, vez: (coluna / COLUNAS) * 0.4 + sorteio() * 0.12,
    })),
  );
  return (s: number, escolhida: number) => {
    const p = s / DURA, k = escolhida >= 0 ? escolhida : pico, nome = entre(p, 0.9, 1);
    g.clearRect(0, 0, L, A);
    for (const c of celulas) {
      const e = curva(entre(p, c.vez, c.vez + 0.45)), x = c.sx + (c.x - c.sx) * e, y = c.sy + (c.y - c.sy) * e;
      g.globalAlpha = (0.45 + 0.55 * e) * (escolhida >= 0 && c.coluna !== k ? 0.4 : 1);
      g.fillStyle = g.strokeStyle = c.coluna === k && e > 0.6 ? destaque : dado[c.fonte];
      if (e < 0.35) quebrada(g, x, y, 7, c.fonte, c.giro * (1 - e));
      else g.fillRect(x - w / 2, y - h / 2, w, h);
    }
    g.globalAlpha = nome;
    g.fillStyle = apoio;
    g.fillRect(0, y1 + 4, L, 1);
    g.fillStyle = titulo;
    g.textAlign = k > COLUNAS * 0.76 ? 'right' : k < COLUNAS * 0.24 ? 'left' : 'center';
    g.fillText(rotulo.replace('{s}', String(k + 1)).replace('{n}', String(contagem[k])), (k + 0.5) * largura, y1 - contagem[k] * passo - 9);
    g.globalAlpha = 1;
  };
};

let parar: (() => void) | undefined;

export function iniciarCelular() {
  parar?.();
  parar = undefined;
  const telaPipe = document.querySelector<HTMLCanvasElement>('[data-mini="pipeline"]');
  const telaGraf = document.querySelector<HTMLCanvasElement>('[data-mini="grafico"]');
  if (!telaPipe || !telaGraf || !telaPipe.clientWidth) return; // no computador, os dois ficam escondidos
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const controller = new AbortController(), { signal } = controller;

  // a pipeline anda só enquanto está à vista
  let pintarPipe = pipeline(telaPipe), quadroPipe = 0;
  const andarPipe = (agora: number) => {
    pintarPipe(agora / 1000);
    quadroPipe = requestAnimationFrame(andarPipe);
  };
  const vigiaPipe = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(quadroPipe);
    if (e.isIntersecting && !parado) quadroPipe = requestAnimationFrame(andarPipe);
  });

  // o gráfico se forma uma vez, quando boa parte dele já apareceu
  let pintarGraf = grafico(telaGraf), quadroGraf = 0, comeco = 0, feito = parado, escolhida = -1;
  const andarGraf = (agora: number) => {
    comeco ||= agora;
    const s = (agora - comeco) / 1000;
    pintarGraf(Math.min(s, DURA), escolhida);
    feito = s >= DURA;
    if (!feito) quadroGraf = requestAnimationFrame(andarGraf);
  };
  const vigiaGraf = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    vigiaGraf.disconnect();
    if (!feito) quadroGraf = requestAnimationFrame(andarGraf);
  }, { threshold: 0.45 });
  const parados = () => {
    if (parado) pintarPipe(4);
    if (feito || !comeco) pintarGraf(feito ? DURA : 0, escolhida);
  };

  const escolher = (e: PointerEvent) => {
    if (!feito) return;
    const r = telaGraf.getBoundingClientRect();
    escolhida = Math.min(27, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 28)));
    pintarGraf(DURA, escolhida);
  };
  telaGraf.addEventListener('pointerdown', escolher, { signal });
  telaGraf.addEventListener('pointermove', escolher, { signal });

  // só a largura importa: a altura da janela muda quando a barra do navegador encolhe
  let largura = telaPipe.clientWidth;
  const refazer = () => {
    pintarPipe = pipeline(telaPipe);
    pintarGraf = grafico(telaGraf);
    parados();
  };
  addEventListener('resize', () => {
    if (!telaPipe.clientWidth || telaPipe.clientWidth === largura) return;
    largura = telaPipe.clientWidth;
    refazer();
  }, { signal });
  document.fonts?.ready.then(() => !signal.aborted && refazer());
  parados();
  vigiaPipe.observe(telaPipe);
  vigiaGraf.observe(telaGraf);

  parar = () => {
    controller.abort();
    vigiaPipe.disconnect();
    vigiaGraf.disconnect();
    cancelAnimationFrame(quadroPipe);
    cancelAnimationFrame(quadroGraf);
  };
}
