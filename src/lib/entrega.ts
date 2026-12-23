// O fim da pipeline (components/Fluxo.astro): do "Em andamento" até o contato.
// - As células, já limpas, descem ao lado dos três passos. O que já uso e o que estudo são pontos do cano; o próximo
//   passo é um ramal tracejado, ainda em construção.
// - Depois, o cano vira na direção do e-mail e termina no ponto dele: é a entrega. O ponto pulsa quando uma célula chega.
// O caminho é medido na tela a cada quadro, então acompanha a rolagem e qualquer tamanho de janela. Só roda com uma das
// duas seções à vista. Com movimento reduzido, fica o desenho parado.
const VAO = 30; // a distância entre uma célula e outra, em px
const RITMO = 62; // px por segundo

import { lerCores } from './cores';

let parar: (() => void) | undefined;

export function iniciarEntrega() {
  parar?.();
  parar = undefined;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-entrega]');
  const estudos = document.querySelector<HTMLElement>('#estudos');
  const contato = document.querySelector<HTMLElement>('#contato');
  const g = canvas?.getContext('2d');
  const titulos = [...(estudos?.querySelectorAll<HTMLElement>('[data-conceito]') ?? [])];
  const titulo = contato?.querySelector<HTMLElement>('h2');
  const ponto = contato?.querySelector<HTMLElement>('.ponto');
  // no celular, a linha é parada e faz parte da página (Estudos.astro)
  if (!matchMedia('(min-width: 56rem)').matches) return;
  if (!canvas || !g || !estudos || !contato || !titulo || !ponto || !titulos.length) return;
  const cores = lerCores();
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let L = 0, A = 0;
  let linha: number[] = []; // o meio da primeira linha de cada frase
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    L = canvas.clientWidth;
    A = canvas.clientHeight;
    canvas.width = L * d;
    canvas.height = A * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    linha = titulos.map((t) => parseFloat(getComputedStyle(t).fontSize) * 0.55);
  };

  let pulso = 0, passadas = 0;
  const desenhar = (s: number, passou: number) => {
    g.clearRect(0, 0, L, A);
    cores.atualizar();
    const nos = titulos.map((t) => t.getBoundingClientRect());
    const fim = ponto.getBoundingClientRect(), xFim = fim.left + fim.width / 2;
    const x = nos[0].left - 38, comeco = estudos.getBoundingClientRect().top + 40;
    const vira = titulo.getBoundingClientRect().top - 40;
    // desce ao lado da lista, vira para o lado do e-mail e cai no ponto
    const trechos: [number, number][] = [[x, comeco], [x, vira], [xFim, vira], [xFim, fim.top]];
    const tamanhos = [vira - comeco, xFim - x, fim.top - vira];
    const total = tamanhos.reduce((a, b) => a + b);
    const em = (d: number): [number, number] => {
      let i = 0;
      while (i < 2 && d > tamanhos[i]) d -= tamanhos[i++];
      const k = Math.min(1, Math.max(0, d / tamanhos[i])), [a, b] = [trechos[i], trechos[i + 1]];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    };

    // o cano
    g.strokeStyle = '#8b938d'; // o mesmo cinza passa pelas partes claras e escuras
    g.lineWidth = 1;
    g.globalAlpha = 0.6;
    g.beginPath();
    g.moveTo(x, comeco);
    g.arcTo(x, vira, x + 16, vira, 16);
    g.arcTo(xFim, vira, xFim, vira + 16, 16);
    g.lineTo(xFim, fim.top);
    g.stroke();

    // os passos: um ponto cheio para o que já uso e o que estudo; o próximo passo, um ramal tracejado e vazio
    nos.forEach((r, i) => {
      const y = r.top + linha[i], proximo = titulos[i].dataset.conceito === 'proximo', lado = 9;
      g.globalAlpha = 1;
      const T = cores.em(y);
      g.fillStyle = T.dado[i];
      g.strokeStyle = T.dado[i];
      if (!proximo) {
        g.fillRect(x - lado / 2, y - lado / 2, lado, lado);
        return;
      }
      const xn = x + 23, vazio = lado + 2;
      g.setLineDash([3, 3]);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(xn - vazio / 2, y);
      g.stroke();
      g.setLineDash([]);
      g.clearRect(xn - vazio / 2, y - vazio / 2, vazio, vazio);
      g.lineWidth = 1.5;
      g.strokeRect(xn - vazio / 2, y - vazio / 2, vazio, vazio);
    });

    // as células, já consertadas
    const n = Math.floor(total / VAO), andou = s * RITMO, r = 2.6;
    for (let i = 0; i < n; i++) {
      const d = (i * VAO + Math.sin(i * 7.3) * 9 + andou) % (n * VAO), [a, b, c] = [em(Math.max(0, d - 9)), em(d), em(d + 9)];
      const px = (a[0] + b[0] + c[0]) / 3, py = (a[1] + b[1] + c[1]) / 3;
      if (py < -5 || py > A + 5) continue;
      const desvio = Math.sin(i * 12.9) * 2.2;
      g.globalAlpha = Math.min(1, d / 60);
      g.fillStyle = cores.em(py).dado[i % 4];
      g.fillRect(px + desvio - r, py + desvio - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;

    // a chegada: o ponto do e-mail pulsa a cada célula
    const chegaram = Math.floor(andou / VAO);
    if (chegaram !== passadas) [passadas, pulso] = [chegaram, 1];
    pulso *= Math.exp(-passou / 160);
    if (!parado && fim.top < A && fim.bottom > 0) ponto.style.transform = `scale(${1 + 0.22 * pulso})`;
  };

  let quadro = 0, antes = 0;
  const visiveis = new Set<Element>();
  const andar = (agora: number) => {
    const passou = antes ? Math.min(60, agora - antes) : 16;
    antes = agora;
    desenhar(parado ? 0 : agora / 1000, passou);
    quadro = visiveis.size ? requestAnimationFrame(andar) : 0;
    if (!quadro) {
      g.clearRect(0, 0, L, A);
      canvas.style.visibility = 'hidden'; // fora de uso, não pesa na rolagem
      antes = 0;
    }
  };
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => (e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)));
    if (!visiveis.size || quadro) return;
    canvas.style.visibility = '';
    quadro = requestAnimationFrame(andar);
  });
  const ro = new ResizeObserver(medir);
  medir();
  canvas.style.visibility = 'hidden';
  ro.observe(canvas);
  io.observe(estudos);
  io.observe(contato);

  parar = () => {
    io.disconnect();
    ro.disconnect();
    cancelAnimationFrame(quadro);
  };
}
