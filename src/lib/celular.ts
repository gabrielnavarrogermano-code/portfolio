// A pipeline no celular e no tablet (components/Presentation.astro): a mesma história do computador (lib/pontos.ts), com as
// mesmas células do começo ao fim: chegam soltas e quebradas, passam pelas quatro correntes, são limpas, juntam-se na
// base e viram o gráfico.
// A diferença é quem manda no movimento. O navegador do celular rola a página por conta própria, e um desenho preso à
// rolagem fica sempre um passo atrás, aos trancos. Aqui o palco fica parado no alto da tela (position: sticky, por conta do
// navegador) e as frases passam embaixo: cada frase que chega só diz qual é a fase, e as células andam até ela pelo tempo.
// As células quebradas são desenhadas uma vez só, numa folha de carimbos, e copiadas dali: é o que deixa cada quadro leve.
// Com movimento reduzido, cada fase aparece pronta.
type Lugar = [number, number];

const COLUNAS = 28, CELULAS = 460, GIROS = 8;
const PASSAGEM = 1.7; // segundos para ir de uma fase à outra
const LADO = 9; // o lado de uma célula quebrada, em px

const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const curva = (t: number) => t * t * (3 - 2 * t);
const mistura = (a: number, b: number, t: number) => a + (b - a) * t;

// Um retângulo girado, com o centro deslocado (dx, dy) do centro da célula
const caixa = (g: CanvasRenderingContext2D, dx: number, dy: number, w: number, h: number, contorno = false) =>
  contorno ? g.strokeRect(dx - w / 2, dy - h / 2, w, h) : g.fillRect(dx - w / 2, dy - h / 2, w, h);
// Os defeitos: 0 vazia, 1 pela metade, 2 partida, 3 no formato errado
const quebrada = (g: CanvasRenderingContext2D, l: number, defeito: number) => {
  if (defeito < 2) caixa(g, 0, 0, l, l, true);
  if (defeito === 1) caixa(g, 0, l / 4, l, l / 2);
  if (defeito === 2) {
    caixa(g, -l * 0.34, -l * 0.15, l * 0.42, l);
    caixa(g, l * 0.34, l * 0.15, l * 0.42, l);
  }
  if (defeito === 3) caixa(g, 0, 0, l * 1.6, l * 0.5);
};

const montar = (canvas: HTMLCanvasElement) => {
  const g = canvas.getContext('2d')!, e = getComputedStyle(canvas), v = (n: string) => e.getPropertyValue(n).trim();
  const d = Math.min(devicePixelRatio || 1, 2), L = canvas.clientWidth, A = canvas.clientHeight;
  canvas.width = Math.round(L * d);
  canvas.height = Math.round(A * d);
  g.setTransform(d, 0, 0, d, 0, 0);
  g.lineWidth = 1;
  g.font = `600 13px ${getComputedStyle(document.body).fontFamily}`;
  const dado = [0, 1, 2, 3].map((i) => v(`--dado-${i}`)), destaque = v('--color-latao'), apoio = v('--color-muted'), titulo = v('--color-heading');
  const nomes = (canvas.dataset.etapas ?? '').split('|'), rotulo = canvas.dataset.rotulo ?? '';

  // A folha de carimbos: uma linha por defeito (e a última para a com erro), uma coluna por giro
  const casa = 20, folha = document.createElement('canvas');
  folha.width = casa * d * GIROS;
  folha.height = casa * d * 5;
  const f = folha.getContext('2d')!;
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < GIROS; i++) {
      const giro = (i / (GIROS - 1) - 0.5) * 1.5, c = Math.cos(giro) * d, s = Math.sin(giro) * d;
      f.setTransform(c, s, -s, c, (i + 0.5) * casa * d, (k + 0.5) * casa * d);
      f.fillStyle = f.strokeStyle = k === 4 ? destaque : dado[k];
      f.lineWidth = 1.2;
      quebrada(f, LADO, k === 4 ? 0 : k);
    }
  const carimbar = (x: number, y: number, linha: number, giro: number, escala: number) =>
    g.drawImage(folha, giro * casa * d, linha * casa * d, casa * d, casa * d, x - (casa * escala) / 2, y - (casa * escala) / 2, casa * escala, casa * escala);

  // Sorteio com semente fixa: o desenho é sempre o mesmo
  let semente = 9;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;

  // As medidas da pipeline
  const x0 = 102, vao = (L - x0 - g.measureText(nomes[4] ?? '').width - 10) / 3, // à direita, o lugar do "com erro"
     meio = x0 + vao * 1.5;
  const yLimpar = A * 0.33, yJuntar = A * 0.62, yDentro = A * 0.55, yBase = A * 0.74, passo = 11;
  const colunas = Math.floor((vao * 3) / passo), linhas = Math.floor((A - yBase - 4) / passo);
  // As medidas do gráfico
  const y0 = 34, y1 = A - 10, largura = L / COLUNAS;
  const pesos = Array.from({ length: COLUNAS }, (_, i) => {
    const t = i / (COLUNAS - 1);
    return 0.3 + 0.18 * Math.sin(t * 5.2 + 0.6) + 0.42 * Math.exp(-((t - 0.68) ** 2) / 0.006) + 0.12 * t + 0.05 * Math.sin(i * 2.3);
  });
  const soma = pesos.reduce((a, b) => a + b), contagem = pesos.map((p) => Math.round((p / soma) * CELULAS));
  const topo = Math.max(...contagem), pico = contagem.indexOf(topo), alturaLinha = (y1 - y0) / topo;
  const w = largura * 0.68, h = alturaLinha * 0.72;

  // Onde cada fonte se espalha no começo
  const NUVENS = [[0.24, 0.27], [0.76, 0.24], [0.28, 0.74], [0.75, 0.72]];
  const celulas = contagem.flatMap((n, coluna) =>
    Array.from({ length: n }, (_, altura) => {
      const fonte = [0.36, 0.63, 0.84].filter((c) => altura / n >= c).length, erro = sorteio() < 0.055;
      const espalha = () => (sorteio() + sorteio() - 1) * 0.3;
      const x = x0 + fonte * vao, dentro = fonte === 1 || fonte === 2, y = dentro ? yDentro : yJuntar;
      const fim = meio + (Math.floor(sorteio() * colunas) - (colunas - 1) / 2) * passo, xErro = L - 8 - sorteio() * 30, yErro = yLimpar + A * 0.09;
      const rota: Lugar[] = erro
        ? [[x, -12], [x, yErro], [xErro, yErro], [xErro, yErro + sorteio() * A * 0.07]]
        : [[x, -12], [x, y], [meio, y], [meio, yBase], [fim, yBase], [fim, yBase + (1 + Math.floor(sorteio() * linhas)) * passo]];
      const trechos = rota.slice(1).map(([a, b], k) => Math.abs(a - rota[k][0]) + Math.abs(b - rota[k][1]));
      return {
        coluna, fonte, erro, rota, trechos, total: trechos.reduce((a, b) => a + b),
        sx: (NUVENS[fonte][0] + espalha()) * L, sy: (NUVENS[fonte][1] + espalha()) * A, tamanho: 0.75 + sorteio() * 0.5,
        gx: (coluna + 0.5) * largura, gy: y1 - (altura + 0.5) * alturaLinha,
        giro: Math.floor(sorteio() * GIROS), fase: sorteio() * 6.28, ritmo: 0.8 + sorteio() * 0.4, inicio: sorteio(), lado: sorteio() * 2 - 1, vez: sorteio(),
      };
    }),
  );

  // s = o tempo; entrada = quanto as células já chegaram (0 a 1); p = a fase: 0 soltas, 1 na pipeline, 2 no gráfico
  return (s: number, entrada: number, p: number, escolhida: number) => {
    g.clearRect(0, 0, L, A);
    const naPipe = entre(p, 0.55, 1) * (1 - entre(p, 1, 1.35)), pronto = entre(p, 1.9, 2), k = escolhida >= 0 ? escolhida : pico;

    if (naPipe > 0) {
      // os canos e os lugares da base, bem fracos; a peneira da limpeza; e o nome de cada etapa
      g.strokeStyle = g.fillStyle = apoio;
      g.globalAlpha = 0.28 * naPipe;
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const x = x0 + i * vao, y = i === 1 || i === 2 ? yDentro : yJuntar;
        g.moveTo(x, yLimpar);
        g.lineTo(x, y);
        g.lineTo(meio, y);
      }
      g.moveTo(meio, yDentro);
      g.lineTo(meio, yBase);
      g.stroke();
      for (let c = 0; c < colunas; c++) for (let l = 1; l <= linhas; l++) g.fillRect(meio + (c - (colunas - 1) / 2) * passo - 1, yBase + l * passo - 1, 2, 2);
      g.globalAlpha = 0.6 * naPipe;
      for (let i = 0; i < 4; i++) g.fillRect(x0 + i * vao - 20, yLimpar, 40, 1);
      g.globalAlpha = naPipe;
      g.textAlign = 'left';
      [A * 0.14, yLimpar, yJuntar, yBase + 26].forEach((y, i) => g.fillText(nomes[i], 0, y + 4));
      g.fillStyle = destaque;
      g.textAlign = 'right';
      g.fillText(nomes[4], L, yLimpar + A * 0.25);
    }

    for (const c of celulas) {
      const e1 = curva(entre(p, c.vez * 0.4, 0.6 + c.vez * 0.4)), ordem = (c.coluna / COLUNAS) * 0.4, e2 = curva(entre(p - 1, ordem, 0.6 + ordem));
      let x = c.gx, y = c.gy, limpa = 1, opaco = 1;
      if (e2 < 1) {
        // solta, flutuando de leve; ao chegar, cai do alto
        const chega = 1 - (1 - entre(entrada, c.vez * 0.5, 0.5 + c.vez * 0.5)) ** 3;
        x = mistura(L * 0.5 + (c.sx - L * 0.5) * 0.35, c.sx, chega) + Math.sin(s * 0.5 * c.ritmo + c.fase) * 5;
        y = mistura(-16, c.sy, chega) + Math.cos(s * 0.43 * c.ritmo + c.fase) * 5;
        limpa = 0;
        opaco = 0.55 + 0.45 * c.vez;
        if (e1 > 0) {
          const u = (c.inicio + s * 0.07 * c.ritmo) % 1;
          let d = Math.min(1, u / 0.86) * c.total, i = 0;
          while (i < c.trechos.length - 1 && d > c.trechos[i]) d -= c.trechos[i++];
          const [a, b] = [c.rota[i], c.rota[i + 1]], t = c.trechos[i] ? Math.min(1, d / c.trechos[i]) : 1;
          let px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
          limpa = i > 0 || py > yLimpar ? 1 : 0;
          if (!limpa) px += c.lado * 15;
          else if (c.erro) py += c.lado * 4;
          else if (i < c.trechos.length - 1) [px, py] = [px + c.lado * 2.2, py + c.lado * 2.2];
          x = mistura(x, px, e1);
          y = mistura(y, py, e1);
          limpa = limpa && e1 > 0.75 ? 1 : 0;
          opaco = mistura(opaco, 1 - entre(u, 0.94, 1), e1);
        }
        x = mistura(x, c.gx, e2);
        y = mistura(y, c.gy, e2);
        opaco = mistura(opaco, 1, e2);
      }
      if (escolhida >= 0 && c.coluna !== k) opaco *= 0.4;
      g.globalAlpha = opaco;
      if (e2 < 0.3 && (!limpa || c.erro)) {
        carimbar(x, y, c.erro && limpa ? 4 : c.erro ? 0 : c.fonte, c.giro, mistura(c.tamanho, 0.85, e1));
        continue;
      }
      // o quadradinho limpo cresce até virar a célula do gráfico
      const lw = mistura(3.8, w, e2), lh = mistura(3.8, h, e2);
      g.fillStyle = c.coluna === k && e2 > 0.7 ? destaque : dado[c.fonte];
      g.fillRect(x - lw / 2, y - lh / 2, lw, lh);
    }

    if (pronto > 0) {
      g.globalAlpha = pronto;
      g.fillStyle = apoio;
      g.fillRect(0, y1 + 4, L, 1);
      g.fillStyle = titulo;
      g.textAlign = k > COLUNAS * 0.76 ? 'right' : k < COLUNAS * 0.24 ? 'left' : 'center';
      g.fillText(rotulo.replace('{s}', String(k + 1)).replace('{n}', String(contagem[k])), (k + 0.5) * largura, y1 - contagem[k] * alturaLinha - 9);
    }
    g.globalAlpha = 1;
  };
};

let parar: (() => void) | undefined;

export function iniciarCelular() {
  parar?.();
  parar = undefined;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-etl]');
  const frases = [...document.querySelectorAll<HTMLElement>('[data-fase]')];
  if (!canvas || !canvas.clientWidth || frases.length < 3) return; // no computador, o palco fica escondido
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const controller = new AbortController(), { signal } = controller;

  let pintar = montar(canvas), quadro = 0, antes = 0, tempo = 0, entrada = parado ? 1 : 0, p = 0, fase = 0, aVista = false, chegando = false, escolhida = -1;
  const andar = (agora: number) => {
    const passou = antes ? Math.min(0.05, (agora - antes) / 1000) : 0.016;
    antes = agora;
    tempo += passou;
    if (chegando) entrada = Math.min(1, entrada + passou / 1.6);
    p = parado ? fase : p < fase ? Math.min(fase, p + passou / PASSAGEM) : Math.max(fase, p - passou / PASSAGEM);
    if (p < 2) escolhida = -1;
    pintar(tempo, entrada, p, escolhida);
    // o gráfico pronto não precisa de mais quadros
    const segue = aVista && !(p === 2 && fase === 2) && !parado;
    quadro = segue ? requestAnimationFrame(andar) : 0;
    if (!segue) antes = 0;
  };
  const pedir = () => (quadro ||= requestAnimationFrame(andar));

  const vigia = new IntersectionObserver(([e]) => {
    aVista = e.isIntersecting;
    chegando ||= e.intersectionRatio >= 0.35; // os dados só caem quando dá para ver
    if (aVista) pedir();
  }, { threshold: [0, 0.35] });
  vigia.observe(canvas);

  // a fase é a da última frase que já entrou na tela (acima dos 14% de baixo)
  const chegou = frases.map(() => false);
  const leitor = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => (chegou[frases.indexOf(e.target as HTMLElement)] = e.isIntersecting || e.boundingClientRect.top < 0));
    fase = Math.max(0, chegou.lastIndexOf(true));
    pedir();
  }, { rootMargin: '0px 0px -14% 0px' });
  frases.forEach((f) => leitor.observe(f));

  // o toque escolhe uma semana do gráfico
  const escolher = (e: PointerEvent) => {
    if (p < 2) return;
    const r = canvas.getBoundingClientRect();
    escolhida = Math.min(COLUNAS - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * COLUNAS)));
    pedir();
  };
  canvas.addEventListener('pointerdown', escolher, { signal });
  canvas.addEventListener('pointermove', escolher, { signal });

  // só a largura importa: a altura da janela muda quando a barra do navegador encolhe
  let largura = canvas.clientWidth;
  const refazer = () => {
    pintar = montar(canvas);
    pedir();
  };
  addEventListener('resize', () => {
    if (!canvas.clientWidth || canvas.clientWidth === largura) return;
    largura = canvas.clientWidth;
    refazer();
  }, { signal });
  document.fonts?.ready.then(() => !signal.aborted && refazer());

  parar = () => {
    controller.abort();
    vigia.disconnect();
    leitor.disconnect();
    cancelAnimationFrame(quadro);
  };
}
