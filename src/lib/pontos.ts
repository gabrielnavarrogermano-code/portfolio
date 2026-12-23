// A pipeline que atravessa o site (components/Fluxo.astro), ligada à rolagem. A pessoa acompanha o dado:
// 0. Capa: os dados entram pelas ferramentas (Coleta, Tratamento, Painéis, Automação, Estudando) e descem.
// 1. "Chegam de formas diferentes": despejam na seção e se espalham; cada fonte tem a sua forma.
// 2. "Extraio, limpo e junto": quatro correntes descem separadas; na limpeza viram o mesmo ponto, as repetidas somem e
//    as com erro são desviadas; depois se juntam e se encaixam numa base só, em linhas e colunas.
// 3. "Filtrar sozinhos": a base vira um gráfico; o mouse (ou o toque) escolhe uma semana.
// 4. A passagem para o projeto: um ponto para cada conta continua até virar o registro dela (lib/contas.ts, pela
//    "ponte"). O desviado na limpeza é o que chega lá sem setor.
// A peça é sempre a mesma, uma célula de planilha: chega quebrada (vazia, pela metade, partida ou no formato errado),
// a limpeza a conserta, e ela é o quadrado do gráfico, da conta no projeto e do ponto do logo.
// O avanço segue a posição das frases, então a rolagem é sempre a do navegador. Os números do gráfico são ilustrativos.
// Com movimento reduzido, só o gráfico pronto aparece, parado.
import { ponte } from './contas';
import { lerCores } from './cores';

// No celular, o gráfico tem menos colunas e bem menos células: a tela é menor e o aparelho, mais fraco
const TELA_LARGA = '(min-width: 56rem)';

const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const curva = (t: number) => t * t * (3 - 2 * t);

// Sorteio com semente fixa: o desenho é sempre o mesmo
let semente = 9;
const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const espalha = () => (sorteio() + sorteio() + sorteio() - 1.5) / 1.5;

const criar = (COLUNAS: number, PONTOS: number) => {
  semente = 9;
  // A altura de cada coluna do gráfico: uma série com ondas e um pico
  const pesos = Array.from({ length: COLUNAS }, (_, i) => {
    const t = i / (COLUNAS - 1);
    return 0.3 + 0.2 * Math.sin(t * 5.2 + 0.6) + 0.34 * Math.exp(-((t - 0.68) ** 2) / 0.006) + 0.12 * t + 0.05 * Math.sin(t * 108.1);
  });
  const soma = pesos.reduce((a, b) => a + b);
  const contagem = pesos.map((v) => Math.round((v / soma) * PONTOS));
  const topo = Math.max(...contagem);
  const pico = contagem.lastIndexOf(topo);

  // As quatro fontes: onde cada uma se espalha (e o defeito de cada uma: célula vazia, pela metade, partida ou no formato errado)
  const NUVENS = [[0.52, 0.3], [0.86, 0.24], [0.62, 0.74], [0.92, 0.66]];
  const pontos = contagem.flatMap((n, coluna) =>
    Array.from({ length: n }, (_, altura) => {
      const parte = altura / n, onda = 0.07 * Math.sin(coluna * 0.42), cortes = [0.36 + onda, 0.63 + onda * 0.6, 0.84 - onda * 0.5];
      const fonte = cortes.filter((c) => parte >= c).length; // as fontes empilhadas em cada coluna do gráfico
      const [cx, cy] = NUVENS[fonte];
      return {
        coluna, altura,
        x: cx + espalha() * 0.3, y: cy + espalha() * 0.34, // solto
        forma: fonte, erro: sorteio() < 0.05, repetido: sorteio() < 0.12, sorte: sorteio(), tamanho: 0.7 + sorteio() * 1.5, giro: sorteio() * 3.14,
        fase: sorteio() * 6.28, ritmo: 0.6 + sorteio() * 0.8,
        faixa: sorteio() * 2 - 1, inicio: sorteio(), // no fluxo
        vez: sorteio(), brilho: 0.35 + sorteio() * 0.65,
        conta: -1, // qual conta do projeto ele vira (-1 = nenhuma)
        rota: [] as [number, number][], distancia: 0, // o caminho na pipeline, calculado em medir()
      };
    }),
  );
  return { COLUNAS, contagem, topo, pico, pontos };
};
type Ponto = ReturnType<typeof criar>['pontos'][number];

// Os pontos da capa, que descem pelas ferramentas
const daCapa = Array.from({ length: 150 }, () => ({
  inicio: sorteio(), forma: Math.floor(sorteio() * 4), giro: sorteio() * 3.14, lado: sorteio() * 2 - 1, longe: sorteio(),
  ritmo: 0.85 + sorteio() * 0.3, acesa: sorteio() < 0.04,
}));

// A altura de cada etapa na pipeline, de 0 (em cima) a 1
const LIMPAR = 0.35, JUNTAR = 0.6, BASE = 0.7;

let parar: (() => void) | undefined;

export function iniciarPontos() {
  parar?.();
  parar = undefined;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-pontos]');
  const cena = document.querySelector<HTMLElement>('[data-cena]');
  const g = canvas?.getContext('2d');
  if (!canvas || !cena || !g) return;
  const tela = matchMedia(TELA_LARGA);
  const { COLUNAS, contagem, topo, pico, pontos } = tela.matches ? criar(48, 1900) : criar(34, 900);
  const falas = [...document.querySelectorAll<HTMLElement>('[data-fala]')];
  // Os textos por onde as células passam entre o gráfico e o projeto: medidos pelas letras, não pela caixa
  // No celular, também as frases, que sobem por cima do desenho
  const leituras = [...document.querySelectorAll((tela.matches ? '' : '#apresentacao .fala h2, [data-fala], ') + '.fatos h3, .fatos p, #projetos .secao-titulo, #projetos .secao-sub, #projetos .pj-ficha')].map((el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return r;
  });
  const palco = document.querySelector<HTMLElement>('[data-palco]');
  const corpo = document.querySelector<HTMLElement>('[data-corpo]');
  const lista = document.querySelector<HTMLElement>('[data-etapas-capa]');
  const itens = [...document.querySelectorAll<HTMLElement>('[data-etapa]')];
  const rotulo = canvas.dataset.rotulo ?? '';
  const nomes = (canvas.dataset.etapas ?? '').split('|');
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cores = lerCores();
  const fonte = getComputedStyle(document.body).fontFamily;

  // Um ponto para cada conta do projeto, tirados de todo o gráfico
  const destinos = parado ? [] : ponte.alvos();
  const contas = destinos.length;
  pontos.forEach((q) => (q.conta = -1));
  for (let i = 0; i < contas; i++) pontos[Math.floor(((i + 0.5) * pontos.length) / contas)].conta = i;
  pontos.forEach((q) => {
    if (q.conta >= 0) {
      const d = destinos[q.conta]; // o mesmo defeito e a mesma inclinação da célula em que ele vai virar
      [q.erro, q.repetido, q.forma, q.giro] = [d.erro, false, d.defeito, 1.57 + d.giro / 0.55];
    }
  });

  let L = 0, A = 0, largo = false, fimTexto = 0;
  let pipe: ReturnType<typeof medidas>;
  // A altura da tela. No celular, a do desenho, que não muda quando a barra do navegador encolhe
  const alto = () => (largo ? innerHeight : A);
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
    pipe = medidas();
    for (const q of pontos) {
      q.rota = caminho(q, pipe);
      q.distancia = q.rota.slice(1).reduce((t, [x, y], i) => t + Math.abs(x - q.rota[i][0]) + Math.abs(y - q.rota[i][1]), 0);
    }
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
    const linha = alto() * (largo ? 0.5 : 0.72);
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
    const saiu = alto() * (largo ? 1 : 0.88) - cena.getBoundingClientRect().bottom;
    const falta = palco ? palco.getBoundingClientRect().top - alto() * 0.38 : -1;
    return { saiu, b: saiu <= 0 ? 0 : falta <= 0 ? 1 : saiu / (saiu + falta) };
  };

  // Um retângulo girado, a partir do centro
  const quadro4 = (g: CanvasPath, x: number, y: number, l: number, a: number, c: number, s: number) => {
    const [lx, ly, ax, ay] = [(l / 2) * c, (l / 2) * s, (-a / 2) * s, (a / 2) * c];
    g.moveTo(x - lx - ax, y - ly - ay);
    g.lineTo(x + lx - ax, y + ly - ay);
    g.lineTo(x + lx + ax, y + ly + ay);
    g.lineTo(x - lx + ax, y - ly + ay);
    g.closePath();
  };
  // As formas de uma célula quebrada, em dois caminhos: o contorno (com a opacidade dele) e o preenchido.
  // t = quanto ela já foi consertada: em 0 está torta e com o defeito da fonte dela; em 1 é um quadrado
  const formas = (x: number, y: number, r: number, defeito: number, giro: number, t: number, traco: (opaco: number) => CanvasPath, cheia: () => CanvasPath) => {
    const k = 1 - t, lado = r * (2 + 2.1 * k), ang = (giro - 1.57) * 0.55 * k, c = Math.cos(ang), s = Math.sin(ang);
    if (defeito === 0 || defeito === 1) {
      // vazia, ou preenchida só até a metade
      quadro4(traco(k), x, y, lado, lado, c, s);
      const cheio = defeito ? 0.5 + 0.5 * t : t, d = (lado * (1 - cheio)) / 2;
      if (cheio > 0.02) quadro4(cheia(), x - d * s, y + d * c, lado, lado * cheio, c, s);
    } else if (defeito === 2) {
      // partida em duas metades desencontradas
      const dx = lado * (0.25 + 0.14 * k), dy = lado * 0.3 * k;
      const g = cheia();
      quadro4(g, x - dx * c + dy * s, y - dx * s - dy * c, lado / 2, lado, c, s);
      quadro4(g, x + dx * c - dy * s, y + dx * s + dy * c, lado / 2, lado, c, s);
    } else {
      // no formato errado: larga e baixa
      quadro4(cheia(), x, y, lado * (1 + 0.75 * k), lado * (1 - 0.5 * k), c, s);
    }
  };
  // Uma célula, desenhada na hora com a cor e a opacidade atuais
  const marca = (x: number, y: number, r: number, defeito: number, giro: number, t: number) => {
    if (t >= 1) {
      g.fillRect(x - r, y - r, r * 2, r * 2);
      return;
    }
    const opaco = g.globalAlpha;
    let contorno = false, preenche = false;
    const tracar = () => {
      if (contorno) g.stroke();
      contorno = false;
      g.globalAlpha = opaco;
    };
    g.lineWidth = 1.1;
    formas(x, y, r, defeito, giro, t, (forca) => {
      g.globalAlpha = opaco * forca;
      g.beginPath();
      contorno = true;
      return g;
    }, () => {
      tracar();
      g.beginPath();
      preenche = true;
      return g;
    });
    tracar();
    if (preenche) g.fill();
  };

  // No celular, as células da mesma cor e quase da mesma opacidade são desenhadas de uma vez só: poucas dezenas de
  // desenhos por quadro, em vez de centenas
  const NIVEIS = 8;
  let lotes = new Map<string, { cor: string; alfa: number; cheio: Path2D; traco: Path2D }>();
  const lote = (cor: string, opaco: number) => {
    const n = Math.ceil(Math.min(1, opaco) * NIVEIS), chave = cor + n;
    let l = lotes.get(chave);
    if (!l) lotes.set(chave, (l = { cor, alfa: (n - 0.5) / NIVEIS, cheio: new Path2D(), traco: new Path2D() }));
    return l;
  };
  const guardar = (cor: string, opaco: number, x: number, y: number, r: number, defeito: number, giro: number, t: number) => {
    if (t >= 1) {
      lote(cor, opaco).cheio.rect(x - r, y - r, r * 2, r * 2);
      return;
    }
    const l = lote(cor, opaco);
    formas(x, y, r, defeito, giro, t, (a) => (a < 1 ? lote(cor, opaco * a) : l).traco, () => l.cheio);
  };
  const despejar = () => {
    g.lineWidth = 1.1;
    for (const l of lotes.values()) {
      g.globalAlpha = l.alfa;
      g.fillStyle = g.strokeStyle = l.cor;
      g.fill(l.cheio);
      g.stroke(l.traco);
    }
    lotes = new Map();
    g.globalAlpha = 1;
  };

  // O cano da capa passa ao lado das ferramentas (na coluna) ou por cima delas (quando ficam em linha)
  const cano = () => {
    if (!lista || itens.length < 5) return null;
    const r = lista.getBoundingClientRect(), t = itens.map((i) => i.getBoundingClientRect().top + 13);
    return { coluna: t[4] - t[3] > 20 && t[1] - t[0] > 20, x: r.left - 30, r, t };
  };

  // 0. Na capa, cada ferramenta faz com o dado o que o nome dela diz
  const desenharCapa = (s: number, ate: number) => {
    const c = cano();
    if (!c || ate <= 0) return;
    g.save();
    g.beginPath();
    g.rect(0, 0, L, ate);
    g.clip();
    const { x: X, r, t } = c, T = cores.em(-1);
    if (!c.coluna) {
      // em linha: entram bagunçados pela esquerda e saem alinhados pela direita
      const Y = r.top - 17;
      for (const q of daCapa) {
        const u = (q.inicio + s * 0.045 * q.ritmo) % 1, solto = 1 - curva(entre(u, 0, 0.4));
        g.globalAlpha = 0.8 * entre(u, 0, 0.06) * (1 - entre(u, 0.92, 1));
        g.fillStyle = g.strokeStyle = q.acesa ? T.destaque : T.dado[q.forma];
        marca(r.left + u * r.width, Y + q.lado * (2.5 + solto * 9), 1.4, q.forma, q.giro, entre(u, 0.3, 0.45));
      }
      g.restore();
      return;
    }
    const inicio = t[0] - 64, fim = A + 20;
    g.strokeStyle = T.apoio;
    g.lineWidth = 1;
    g.globalAlpha = 0.4;
    g.beginPath();
    g.moveTo(X, t[0]);
    g.lineTo(X, t[4] - 12);
    g.stroke();
    g.setLineDash([4, 6]); // de "Estudando" em diante, o trecho em construção
    g.beginPath();
    g.moveTo(X, t[4] - 12);
    g.lineTo(X, fim);
    g.stroke();
    g.setLineDash([]);
    // Painéis: as colunas de um gráfico que sobem e descem com o que passa
    g.globalAlpha = 0.9;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = T.dado[i];
      const h = 5 + 13 * (0.5 + 0.5 * Math.sin(s * 0.9 + i * 1.7));
      g.fillRect(X - 17 - i * 6, t[2] + 8 - h, 4, h);
    }
    for (const q of daCapa) {
      const u = (q.inicio + s * 0.04 * q.ritmo) % 1;
      let y = inicio + u * (fim - inicio);
      const solto = 1 - curva(entre(y, inicio, t[0] + 6)); // Coleta: vêm de longe e entram no cano
      let x = X + q.lado * (solto * (30 + q.longe * 80) + 4.5 - 3 * entre(y, t[1] - 10, t[1] + 12));
      const volta = entre(y, t[3] - 15, t[3] + 15); // Automação: dão uma volta, como a rotina que se repete
      if (volta > 0 && volta < 1) {
        x += 11 * (Math.cos(volta * 6.283) - 1);
        y -= 11 * Math.sin(volta * 6.283);
      }
      g.globalAlpha = 0.9 * entre(u, 0, 0.1) * (y > t[4] - 10 && Math.floor(y / 7) % 2 ? 0.2 : 1);
      g.fillStyle = g.strokeStyle = q.acesa ? T.destaque : T.dado[q.forma];
      marca(x, y, 1.7, q.forma, q.giro, entre(y, t[1] - 8, t[1] + 14)); // Tratamento: todas viram o mesmo ponto
    }
    g.restore();
  };

  // O caminho de um ponto, em trechos retos, como uma tubulação: desce pela corrente da fonte dele, vira para o meio,
  // desce junto com as outras e se distribui pela base, da coluna certa para a linha certa. O com erro vira antes.
  const caminho = (q: Ponto, m: ReturnType<typeof medidas>): [number, number][] => {
    const { topoP, alturaP, cx, w, celula, colunas, linhas, xErro } = m;
    const em = (f: number) => topoP + f * alturaP;
    const xf = cx + (q.forma - 1.5) * w * m.vao;
    if (q.erro) {
      const y = em(LIMPAR + 0.09);
      return [[xf, em(0)], [xf, y], [xErro - q.sorte * w * 0.09, y], [xErro - q.sorte * w * 0.09, y + (0.02 + 0.07 * q.brilho) * alturaP]];
    }
    const deFora = q.forma === 0 || q.forma === 3;
    const yj = em(deFora ? JUNTAR : JUNTAR - 0.065), yb = em(BASE); // as de dentro viram antes, para não se cruzarem
    const col = Math.floor(q.sorte * colunas), lin = Math.floor((q.giro / 3.14) * linhas);
    const x = cx + (col - (colunas - 1) / 2) * celula;
    return [[xf, em(0)], [xf, yj], [cx, yj], [cx, yb], [x, yb], [x, yb + (lin + 1) * celula]];
  };
  // O lugar a uma certa distância do começo do caminho
  const noCaminho = (c: [number, number][], d: number): [number, number] => {
    for (let i = 1; i < c.length; i++) {
      const [ax, ay] = c[i - 1], [bx, by] = c[i], t = Math.abs(bx - ax) + Math.abs(by - ay);
      if (d <= t || i === c.length - 1) {
        const k = t ? Math.min(1, d / t) : 1;
        return [ax + (bx - ax) * k, ay + (by - ay) * k];
      }
      d -= t;
    }
    return c[0];
  };

  // 2. Onde um ponto está na pipeline. u = o avanço dele, de 0 a 1 (anda até 0,82 e depois fica no lugar)
  const naPipeline = (q: Ponto, u: number, m: ReturnType<typeof medidas>) => {
    const c = q.rota, total = q.distancia;
    const d = Math.min(1, u / 0.82) * total, canto = largo ? 15 : 8;
    // a média de três lugares próximos arredonda os cantos
    const [a, b, e] = [noCaminho(c, Math.max(0, d - canto)), noCaminho(c, d), noCaminho(c, Math.min(total, d + canto))];
    const f = (b[1] - m.topoP) / m.alturaP;
    const limpo = b[0] !== c[0][0] ? 1 : entre(f, LIMPAR - 0.02, LIMPAR + 0.03);
    const chegou = entre(d, total - 40, total);
    const folga = q.faixa * m.w * (0.05 - 0.04 * curva(limpo)) * (1 - chegou);
    let opaco = entre(u, 0, 0.04) * (1 - entre(u, 0.96, 1));
    if (q.repetido) opaco *= 1 - entre(d, (LIMPAR - 0.01) * m.alturaP, (LIMPAR + 0.05) * m.alturaP);
    return {
      x: (a[0] + b[0] + e[0]) / 3 + folga + Math.sin(f * 22 + q.fase) * 7 * (1 - limpo),
      y: (a[1] + b[1] + e[1]) / 3 + folga * limpo,
      limpo, opaco, corre: 1 - chegou,
    };
  };
  const medidas = () => {
    const { x0, x1 } = area(), w = x1 - x0;
    return largo
      ? { topoP: -A * 0.02, alturaP: A, cx: x0 + w / 2 + 22, w, celula: Math.min(19, A * 0.024), colunas: Math.floor((w * 0.62) / 19), linhas: 9, xErro: x1, x0, vao: 0.2 }
      : { topoP: 40, alturaP: A * 0.53, cx: x0 + w / 2 + 16, w, celula: 10, colunas: 19, linhas: 9, xErro: x1, x0, vao: 0.18 };
  };

  const desenhar = (tempo: number, saiu: number, b: number) => {
    g.clearRect(0, 0, L, A);
    cores.atualizar();
    const oy = Math.max(0, corpo?.getBoundingClientRect().top ?? 0); // o quanto a seção ainda não subiu
    if (oy > 0 && !parado) desenharCapa(tempo / 1000, oy);
    if (oy >= A) return;
    const entrada = parado ? 1 : 1 - oy / A;
    const boca = oy > 0 ? cano() : null; // por onde os dados da capa caem na seção
    const xBoca = boca ? (boca.coluna ? boca.x : boca.r.right) : L / 2;
    const { x0, x1, y0, y1 } = area();
    const largura = (x1 - x0) / COLUNAS, passo = Math.min((y1 - y0) / topo, largura * 0.95);
    const raio = Math.min(largura, passo * 1.3) * 0.31; // com folga entre as células, para ver cada uma
    const t1 = entre(p, 0.2, 0.46), t2 = entre(p, 0.62, 0.9), s = tempo / 1000;
    const alvos = b > 0 && contas ? ponte.alvos() : [];
    const chegada = entre(b, 0.92, 1);
    const textos = b > 0 || !largo ? leituras.map((r) => r.getBoundingClientRect()).filter((r) => r.bottom > 0 && r.top < A) : [];

    for (const q of pontos) {
      const e1 = curva(entre(t1, q.vez * 0.45, 0.55 + q.vez * 0.45));
      const ordem = (q.coluna / COLUNAS) * 0.45;
      const e2 = curva(entre(t2, ordem, 0.55 + ordem));

      let x = 0, y = 0, limpo = 1, corre = 0, surge = 1, u = 0;
      if (e2 < 1) {
        const sx = (largo ? q.x : (q.x - 0.34) * 1.35) * L + Math.sin(s * 0.25 * q.ritmo + q.fase) * 16;
        const sy = q.y * A * (largo ? 1 : 0.62) + Math.cos(s * 0.21 * q.ritmo + q.fase) * 14;
        u = (q.inicio + s * 0.034 * q.ritmo) % 1;
        const n = naPipeline(q, u, pipe);
        x = sx + (n.x - sx) * e1;
        y = sy + (n.y - sy) * e1;
        limpo = Math.max(n.limpo * e1, e2);
        corre = n.corre * entre(e1, 0.93, 1) * (1 - entre(e2, 0, 0.06)); // só com a pipeline já formada
        surge = 1 - (1 - n.opaco) * e1 * (1 - e2);
        if (entrada < 1) {
          // o que saiu da capa despeja pela mesma boca e se espalha
          const e = curva(entre(entrada, q.vez * 0.5, 0.5 + q.vez * 0.5));
          x = xBoca + (x - xBoca) * e;
          y *= e;
          surge *= entre(e, 0, 0.12);
        }
      }
      const gx = x0 + (q.coluna + 0.5) * largura, gy = y1 - (q.altura + 0.5) * passo;
      x += (gx - x) * e2;
      y += (gy - y) * e2;

      const destaque = q.coluna === (escolhida >= 0 ? escolhida : pico);
      let acesa = (e2 > 0.6 && destaque) || (q.erro && limpo > 0.3 && e2 < 0.6); // a coluna escolhida e os com erro
      let opaco = q.brilho * (1 - e1) + e1 * (0.45 + 0.55 * q.brilho);
      opaco += (1 - opaco) * e2 * 0.92;
      opaco *= surge;
      if (e2 > 0.6 && escolhida >= 0 && !destaque) opaco *= 0.38;
      if (largo && e2 < 1) opaco *= 0.14 + 0.86 * entre(x, fimTexto - L * 0.1, fimTexto + L * 0.05); // atrás das frases, quase some
      if (!largo && e2 < 1) opaco *= 1 - entre(y, A * 0.46, A * 0.56); // no celular, as frases ficam embaixo
      let r = (q.tamanho * (largo ? 1.15 : 0.8) * (1 - e1) + (1.15 + q.vez * 0.55) * e1) * (1 - e2) + raio * e2;

      if (saiu > 0) {
        const alvoConta = q.conta >= 0 ? alvos[q.conta] : undefined;
        if (alvoConta) {
          // vira um registro: desce solto e espera na metade de baixo da tela até o palco das contas chegar
          const e = curva(entre(b, q.vez * 0.2, 0.7 + q.vez * 0.2));
          const espera = A * (0.5 + 0.42 * q.inicio) + Math.sin(s * 0.6 * q.ritmo + q.fase) * 8 * (1 - chegada);
          x += (alvoConta.x - x) * e;
          y += (Math.min(alvoConta.y, espera) - y) * e;
          r += (alvoConta.lado / 4.1 - r) * curva(entre(b, 0.6, 0.86)) + (3.2 - r) * e * (1 - entre(b, 0.6, 0.86)); // chega no tamanho da célula
          limpo = Math.min(limpo, 1 - entre(b, 0.55, 0.8)); // e volta a ser o que era antes do painel: quebrada
          // no caminho, fica mais fraco; acende perto de virar o registro
          opaco += (0.55 + 0.45 * entre(b, 0.68, 0.84) - opaco) * e;
          opaco *= 1 - chegada;
          if (e > 0.3) acesa = alvoConta.erro;
          if (alvoConta.erro) [r, opaco] = [r + 1.4 * e, (1 - chegada) * Math.max(opaco, 0.9 * e)];
        } else {
          const cai = entre(saiu, q.vez * A * 0.14, A * (0.28 + q.vez * 0.14));
          if (cai >= 1) continue;
          y += cai * cai * A * 0.4;
          opaco *= 1 - cai;
        }
      }

      y += oy;
      if (y < oy) continue;
      // some ao chegar perto de um texto e volta do outro lado
      for (const t of textos) opaco *= entre(Math.hypot(Math.max(t.left - x, 0, x - t.right), Math.max(t.top - y, 0, y - t.bottom)), r + 4, r + (largo ? 34 : 18));
      if (opaco < 0.01) continue;
      const T = cores.em(y);
      g.globalAlpha = opaco;
      g.fillStyle = g.strokeStyle = acesa ? T.destaque : T.dado[q.forma]; // a cor da fonte vai com o dado até o fim
      // na pipeline, um rastro mostra de onde o ponto veio
      if (largo && corre > 0.3 && u > 0.02) {
        const a = naPipeline(q, u - 0.011, pipe);
        g.globalAlpha = opaco * 0.4 * corre;
        g.lineWidth = r;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(a.x, a.y + oy);
        g.stroke();
        g.globalAlpha = opaco;
      }
      const defeito = q.erro ? 0 : q.forma, certo = q.erro && saiu <= 0 ? e2 : q.conta >= 0 && q.erro ? 0 : limpo; // a com erro segue vazia
      if (largo) marca(x, y, r, defeito, q.giro, certo);
      else guardar(acesa ? T.destaque : T.dado[q.forma], opaco, x, y, r, defeito, q.giro, certo);
    }
    if (!largo) despejar();

    // o nome de cada etapa, enquanto a frase dela está na tela
    const nomeado = entre(p, 0.4, 0.48) * (1 - entre(p, 0.6, 0.68)) * (parado ? 0 : 1);
    if (nomeado > 0) {
      const em = (f: number) => pipe.topoP + f * pipe.alturaP;
      g.globalAlpha = nomeado;
      g.font = `600 ${largo ? 15 : 13}px ${fonte}`;
      g.textAlign = 'left';
      [0.15, LIMPAR, JUNTAR - 0.03, BASE + 0.1].forEach((f, i) => {
        g.fillStyle = cores.em(em(f)).apoio;
        g.fillText(nomes[i], pipe.x0, em(f) + 5);
      });
      g.fillStyle = cores.em(em(LIMPAR + 0.23)).destaque;
      g.textAlign = 'right';
      g.fillText(nomes[4], pipe.xErro, em(LIMPAR + 0.23));
      // a peneira da limpeza: um traço embaixo de cada corrente
      g.strokeStyle = cores.em(em(LIMPAR)).apoio;
      g.globalAlpha = nomeado * 0.5;
      g.lineWidth = 1;
      g.beginPath();
      for (let k = 0; k < 4; k++) {
        const c = pipe.cx + (k - 1.5) * pipe.w * pipe.vao;
        g.moveTo(c - pipe.w * 0.07, em(LIMPAR));
        g.lineTo(c + pipe.w * 0.07, em(LIMPAR));
      }
      g.stroke();
    }

    const pronto = entre(p, 0.9, 0.97) * (1 - entre(saiu, 0, A * 0.14));
    if (pronto > 0) {
      const k = escolhida >= 0 ? escolhida : pico;
      g.globalAlpha = pronto;
      g.strokeStyle = cores.em(y1).apoio;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x0, y1 + 6);
      g.lineTo(x1, y1 + 6);
      g.stroke();
      g.fillStyle = cores.em(y0).titulo;
      g.font = `600 15px ${fonte}`;
      g.textAlign = k > COLUNAS * (largo ? 0.85 : 0.78) ? 'right' : k < COLUNAS * (largo ? 0.12 : 0.22) ? 'left' : 'center';
      g.fillText(rotulo.replace('{s}', String(k + 1)).replace('{n}', String(contagem[k])), x0 + (k + 0.5) * largura, y1 - contagem[k] * passo - 14);
    }
    g.globalAlpha = 1;
  };

  let quadro = 0, antes = 0, limpo = true;
  const andar = (agora: number) => {
    const { saiu, b } = passagem();
    const chegada = contas ? entre(b, 0.92, 1) : 1;
    if (chegada !== ponte.chegada) {
      ponte.chegada = chegada;
      ponte.pedir();
    }
    // fora da cena e da passagem, nada roda
    if (b >= 1 || (!contas && saiu > A)) {
      if (!limpo) g.clearRect(0, 0, L, A);
      limpo = true;
      canvas.style.visibility = 'hidden'; // fora de uso, não pesa na rolagem
      quadro = antes = 0;
      return;
    }
    const passou = antes ? Math.min(60, agora - antes) : 1000; // ao entrar, começa já no estado certo
    antes = agora;
    p += (alvo() - p) * (1 - Math.exp(-passou / 130));
    if (limpo) canvas.style.visibility = '';
    limpo = false;
    desenhar(parado ? 0 : agora, saiu, b);
    quadro = requestAnimationFrame(andar);
  };
  const pedir = () => (quadro ||= requestAnimationFrame(andar));

  // O filtro: a coluna embaixo do mouse ou do dedo
  const filtrar = (e: PointerEvent) => {
    if (!quadro || p < 0.88) return;
    const { x0, x1, y0, y1 } = area();
    const y = e.clientY;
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
  // mudou de celular para computador (ou girou o tablet): refaz com a outra quantidade de células
  tela.addEventListener('change', () => iniciarPontos(), { signal });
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
