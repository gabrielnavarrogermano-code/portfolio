// O site para o lado (só no computador, a partir de 56rem): a rolagem normal da página move um trilho horizontal.
// A pessoa rola a rodinha para baixo, como em qualquer site, e as seções passam da direita para a esquerda.
// Como funciona:
// - o .trilho ganha a altura do caminho (a largura do trilho menos uma tela, dividida pelo PASSO, mais uma tela de
//   altura): cada pixel rolado leva o trilho PASSO pixels para o lado;
// - o <main> fica preso no topo (sticky) e anda para o lado com transform;
// - inércia: o trilho não pula junto com cada giro da rodinha; ele desliza até a posição e desacelera, como se
//   tivesse peso;
// - profundidade: o nome gigante de cada painel fica "mais ao fundo" e anda mais devagar ao entrar e ao sair;
//   com o painel inteiro na tela, ele para no lugar (inteiro, sem cortar);
// - o fundo: cada painel tem um tom de azul escuro (--tom, no global.css) e o trilho pinta um degradê contínuo
//   entre eles, então a cor muda aos poucos enquanto a pessoa anda;
// - o trackpad deslizando para o lado também anda (vira rolagem vertical);
// - embaixo, o indicador "01 — 05" com um ponto que anda na linha mostra onde a pessoa está.
// Com movimento reduzido: sem inércia e sem profundidade (o trilho acompanha a rolagem direto).
// No celular (ou se a janela fica estreita), tudo isso se desfaz e o site desce normal.
// Os links internos (#contato, #projetos, o menu) vão para o painel certo por posicaoNoTrilho (smooth-scroll.ts).

let parar: (() => void) | undefined;
let estado: { caixa: HTMLElement; main: HTMLElement } | null = null;

const LARGO = '(min-width: 56rem)';
const PASSO = 1.8; // quantos pixels o trilho anda para o lado a cada pixel rolado (maior = menos rodinha)
const INERCIA = 0.11; // quanto do caminho que falta o trilho anda a cada quadro (menor = mais pesado)
const FUNDO = 0.35; // quanto o nome de fundo fica para trás ao entrar e ao sair

// Os painéis: cada filho do <main>; o #projetos é um grupo, então cada projeto dentro dele é um painel
const paineisDe = (main: HTMLElement) =>
  [...main.children].flatMap((el) =>
    el.id === 'projetos' ? [...el.children] : el instanceof HTMLElement && el.tagName !== 'SCRIPT' ? [el] : [],
  ) as HTMLElement[];

/** Onde a página precisa estar (scrollY) para mostrar o painel que contém `alvo`; null fora do trilho. */
export function posicaoNoTrilho(alvo: Element): number | null {
  if (!estado || !document.documentElement.classList.contains('trilho')) return null;
  const { caixa, main } = estado;
  if (!main.contains(alvo)) return null;
  const painel =
    paineisDe(main).find((p) => p === alvo || p.contains(alvo)) ??
    (alvo.id === 'projetos' ? paineisDe(main).find((p) => alvo.contains(p)) : undefined);
  if (!painel) return null;
  return caixa.offsetTop + painel.offsetLeft / PASSO;
}

// O nome gigante de cada painel: o maior tamanho (até 19% da altura da tela) em que ele cabe inteiro na largura
// do painel, com 3% de margem de cada lado. Mede o texto na fonte dos títulos, a 100px, e faz a regra de três.
const medidor = document.createElement('canvas').getContext('2d');
function tamanhoDoNome(nome: string, largura: number) {
  if (!medidor) return innerHeight * 0.18;
  const familia = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif';
  medidor.font = `800 100px ${familia}`;
  const largura100 = medidor.measureText(nome).width * 0.985; // o espaçamento das letras aperta um pouco
  return Math.floor(Math.min(innerHeight * 0.19, ((largura - innerWidth * 0.06) / largura100) * 100));
}

export function iniciarTrilho() {
  parar?.();
  const root = document.documentElement;
  const caixa = document.querySelector<HTMLElement>('[data-trilho]');
  const main = caixa?.querySelector<HTMLElement>('main');
  if (!caixa || !main) {
    root.classList.remove('trilho');
    estado = null;
    return;
  }

  const controller = new AbortController();
  const { signal } = controller;
  const largo = matchMedia(LARGO);
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // o indicador de baixo
  const indicador = document.createElement('div');
  indicador.className = 'trilho-indicador';
  indicador.setAttribute('aria-hidden', 'true');
  indicador.innerHTML = '<span data-atual>01</span><span class="trilho-linha"><i></i></span><span data-total></span>';
  const atualEl = indicador.querySelector<HTMLElement>('[data-atual]')!;
  const ponto = indicador.querySelector<HTMLElement>('i')!;

  type Painel = { el: HTMLElement; inicio: number; largura: number; nome: HTMLElement | null };
  let ligado = false;
  let paineis: Painel[] = [];
  let maximo = 0;
  let topo = 0;
  let quadro = 0;
  let x = 0; // onde o trilho está
  let ultimoI = -1;

  const pintar = () => {
    quadro = 0;
    if (!ligado) return;
    const alvo = Math.min(maximo, Math.max(0, (scrollY - topo) * PASSO));
    // a inércia: anda uma parte do que falta; perto o bastante, encosta
    x = parado || Math.abs(alvo - x) < 0.5 ? alvo : x + (alvo - x) * INERCIA;
    main.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;
    ponto.style.left = `${maximo ? (x / maximo) * 100 : 0}%`;

    for (const p of paineis) {
      if (!p.nome) continue;
      // quanto falta para o painel ficar inteiro na tela (positivo entrando, negativo saindo, zero dentro)
      const fim = p.inicio + p.largura - innerWidth;
      const fora = x < p.inicio ? p.inicio - x : x > fim ? fim - x : 0;
      if (Math.abs(fora) > innerWidth * 1.2) continue; // longe da tela: não mexe
      p.nome.style.transform = parado ? '' : `translate3d(${(-fora * FUNDO).toFixed(1)}px, 0, 0)`;
    }

    // o painel atual: o último que já passou da metade da tela
    let i = 0;
    for (let k = 0; k < paineis.length; k++) if (paineis[k].inicio <= x + innerWidth / 2) i = k;
    if (i !== ultimoI) {
      ultimoI = i;
      atualEl.textContent = String(i + 1).padStart(2, '0');
    }

    if (x !== alvo) pedir();
  };
  const pedir = () => {
    if (!quadro) quadro = requestAnimationFrame(pintar);
  };

  // o degradê do fundo: o tom de cada painel no centro dele, misturando com o vizinho no meio do caminho
  const pintarFundo = () => {
    const paradas = paineis.map((p) => {
      const tom = getComputedStyle(p.el).getPropertyValue('--tom').trim() || getComputedStyle(root).getPropertyValue('--color-bg');
      return `${tom} ${Math.round(p.inicio + p.largura / 2)}px`;
    });
    main.style.background = paradas.length > 1 ? `linear-gradient(to right, ${paradas.join(', ')})` : '';
  };

  const medir = () => {
    if (!largo.matches) return desligar();
    if (!ligado) {
      ligado = true;
      root.classList.add('trilho');
      document.body.appendChild(indicador);
    }
    paineis = paineisDe(main).map((el) => {
      // o nome de fundo: um elemento próprio (para poder andar mais devagar que o painel)
      let nome = el.querySelector<HTMLElement>(':scope > .fantasma');
      const texto = el.dataset.fantasma;
      if (texto && !nome) {
        nome = document.createElement('span');
        nome.className = 'fantasma';
        nome.setAttribute('aria-hidden', 'true');
        nome.textContent = texto;
        el.appendChild(nome);
      }
      if (nome && texto) nome.style.fontSize = `${tamanhoDoNome(texto, el.offsetWidth)}px`;
      return { el, inicio: el.offsetLeft, largura: el.offsetWidth, nome };
    });
    maximo = Math.max(0, main.scrollWidth - innerWidth);
    caixa.style.height = `${Math.ceil(maximo / PASSO) + innerHeight}px`;
    topo = caixa.offsetTop;
    indicador.querySelector('[data-total]')!.textContent = String(paineis.length).padStart(2, '0');
    pintarFundo();
    ultimoI = -1;
    x = Math.min(maximo, Math.max(0, (scrollY - topo) * PASSO));
    pedir();
  };

  const desligar = () => {
    if (!ligado) return;
    ligado = false;
    root.classList.remove('trilho');
    caixa.style.height = '';
    main.style.transform = '';
    main.style.background = '';
    for (const p of paineis) p.nome?.remove();
    paineis = [];
    indicador.remove();
  };

  estado = { caixa, main };
  addEventListener('scroll', pedir, { passive: true, signal });
  addEventListener('resize', medir, { signal });
  largo.addEventListener('change', medir, { signal });
  // o trackpad deslizando para o lado: vira rolagem da página (que move o trilho)
  addEventListener(
    'wheel',
    (e) => {
      if (!ligado || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      scrollBy({ top: e.deltaX / PASSO, behavior: 'instant' });
    },
    { passive: true, signal },
  );
  // as fontes e as imagens mudam a largura das seções: mede de novo quando chegam
  const ro = new ResizeObserver(() => medir());
  ro.observe(main);
  medir();
  // os nomes de fundo são medidos na fonte dos títulos: mede de novo quando ela chega
  document.fonts.ready.then(() => !signal.aborted && medir());

  // chegou com #contato (ou outro) no endereço: vai para o painel certo
  if (location.hash) {
    const alvo = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const y = alvo ? posicaoNoTrilho(alvo) : null;
    if (y !== null) scrollTo({ top: y, behavior: 'instant' });
  }

  parar = () => {
    controller.abort();
    ro.disconnect();
    cancelAnimationFrame(quadro);
    desligar();
    estado = null;
  };
  signal.addEventListener('abort', () => cancelAnimationFrame(quadro));
}
