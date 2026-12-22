// Estende a foto para os lados, para cima e para baixo, como um fundo escuro e apagado que continua o da foto.
// - em volta: as bordas da foto prolongadas, muito desfocadas, sem o brilho dos tubos (a luz é limitada a um
//   escuro), quase sem cor, morrendo num escuro neutro conforme se afastam;
// - na foto: só as faixas da borda (120px dos lados, 50px em cima; embaixo não, onde estão as pernas) se dissolvem
//   nesse fundo. A pessoa nunca é tocada (fica a mais de 170px das laterais).
// uso: node estender.cjs entrada saida margemLados margemCimaBaixo
const sharp = require('sharp');
const [entrada, saida, mL = '1400', mV = '300'] = process.argv.slice(2);
const ML = +mL, MV = +mV, LADO = 120, TOPO = 62;
(async () => {
  const { data: foto, info } = await sharp(entrada).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, W = w + 2 * ML, H = h + 2 * MV;
  // a cópia para o fundo: a mesma foto sem o brilho dos tubos (cada pixel limitado a um escuro)
  const TETO_FONTE = 34;
  const apagada = Buffer.from(foto);
  for (let i = 0; i < apagada.length; i += 3) {
    const lum = 0.299 * apagada[i] + 0.587 * apagada[i + 1] + 0.114 * apagada[i + 2];
    if (lum > TETO_FONTE) { const k = TETO_FONTE / lum; apagada[i] *= k; apagada[i + 1] *= k; apagada[i + 2] *= k; }
  }
  const esticada = Buffer.alloc(W * H * 3); // a foto original esticada (para o miolo)
  const esticadaApagada = Buffer.alloc(W * H * 3); // a cópia apagada esticada (para o fundo)
  for (let Y = 0; Y < H; Y++) {
    const py = Math.min(h - 1, Math.max(0, Y - MV));
    for (let X = 0; X < W; X++) {
      const px = Math.min(w - 1, Math.max(0, X - ML));
      const o = (Y * W + X) * 3, i = (py * w + px) * 3;
      esticada[o] = foto[i]; esticada[o + 1] = foto[i + 1]; esticada[o + 2] = foto[i + 2];
      esticadaApagada[o] = apagada[i]; esticadaApagada[o + 1] = apagada[i + 1]; esticadaApagada[o + 2] = apagada[i + 2];
    }
  }
  const borrada = await sharp(esticadaApagada, { raw: { width: W, height: H, channels: 3 } }).blur(70).raw().toBuffer();
  const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const escuro = [11, 12, 20];
  const TETO = 36; // o fundo nunca passa desse brilho: sem manchas de luz dos tubos
  // o fundo "morto" num ponto: a cor borrada, limitada a um escuro, quase sem cor, indo para o escuro neutro
  const fundo = (o, d) => {
    let r = borrada[o], g = borrada[o + 1], b = borrada[o + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const k = lum > TETO ? TETO / lum : 1;
    r *= k; g *= k; b *= k;
    const l2 = lum * k, cinza = 0.65;
    r = r * (1 - cinza) + l2 * cinza; g = g * (1 - cinza) + l2 * cinza; b = b * (1 - cinza) + l2 * cinza;
    const morte = ss(0, 500, d);
    return [r * (1 - morte) + escuro[0] * morte, g * (1 - morte) + escuro[1] * morte, b * (1 - morte) + escuro[2] * morte];
  };
  const out = Buffer.alloc(W * H * 3);
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W; X++) {
      const o = (Y * W + X) * 3;
      const dentro = X >= ML && X < ML + w && Y >= MV && Y < MV + h;
      if (!dentro) {
        const dx = Math.max(ML - X, X - (ML + w - 1), 0), dy = Math.max(MV - Y, Y - (MV + h - 1), 0);
        const f = fundo(o, Math.hypot(dx, dy));
        out[o] = f[0]; out[o + 1] = f[1]; out[o + 2] = f[2];
        continue;
      }
      // dentro da foto: só as faixas da borda se misturam com o fundo (embaixo não)
      const x = X - ML, y = Y - MV;
      const borda = Math.min(ss(0, LADO, x), ss(0, LADO, w - 1 - x), ss(0, TOPO, y));
      if (borda >= 1) { out[o] = esticada[o]; out[o + 1] = esticada[o + 1]; out[o + 2] = esticada[o + 2]; continue; }
      const f = fundo(o, 0);
      for (let c = 0; c < 3; c++) out[o + c] = Math.round(esticada[o + c] * borda + f[c] * (1 - borda));
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88, mozjpeg: true }).toFile(saida);
  console.log('ok', W, 'x', H);
})();
