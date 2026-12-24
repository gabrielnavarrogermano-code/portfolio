// Gera a imagem de prévia do link (LinkedIn, WhatsApp etc.) nos dois idiomas: public/previa-pt.jpg e public/previa-en.jpg.
// Usa a foto, as colunas e as duas fontes da capa (a do nome e a dos títulos), tiradas do site já compilado. Rode de novo se a capa, o nome ou a cor mudarem.
// uso: npm run build && node scripts/gerar-previa.cjs   (precisa do Google Chrome; para outro caminho, use a variável CHROME)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const sharp = require('sharp');

const raiz = path.join(__dirname, '..');
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].find((c) => c && fs.existsSync(c));
if (!chrome) throw new Error('Google Chrome não encontrado');

const compilado = fs.readFileSync(path.join(raiz, 'dist/index.html'), 'utf8');
const regras = [...new Set(compilado.match(/@font-face\{[^}]*\}/g) ?? [])].filter((r) => r.includes('url('));
const embutir = (nome, familia) => {
  const achadas = regras.filter((r) => new RegExp(`font-family:"?${nome}-[0-9a-f]+"?;`).test(r));
  if (!achadas.length) throw new Error(`Fonte ${nome} não encontrada em dist: rode npm run build antes`);
  return achadas
    .map((r) => {
      const arquivo = r.match(/url\("?([^")]+)"?\)/)[1];
      const peso = r.match(/font-weight:([^;}]+)/)?.[1] ?? '400';
      return `@font-face{font-family:${familia};font-weight:${peso};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(raiz, 'dist', arquivo)).toString('base64')})}`;
    })
    .join('');
};
const fontes = embutir('Sentient', 'F') + embutir('Technor', 'N');
const nome = [...'GABRIELNAVARROGERMANO'].map((l) => `<b>${l}</b>`).join('');
// as colunas do fundo, com a mesma série da capa (components/FundoCapa.astro)
const serie = Array.from({ length: 22 }, (_, i) => {
  const t = i / 21;
  return 0.34 + 0.2 * Math.sin(t * 5.2 + 0.6) + 0.42 * Math.exp(-((t - 0.68) ** 2) / 0.008) + 0.12 * t + 0.05 * Math.sin(i * 2.3);
});
const colunas = serie.map((v) => `<u style="height:${Math.round((v / Math.max(...serie)) * 560)}px"></u>`).join('');

const versoes = { pt: 'Análise de dados e BI.', en: 'Data analysis and BI.' };

(async () => {
  const foto = (await sharp(path.join(raiz, 'src/assets/gabriel-cinza.jpg')).jpeg({ quality: 92 }).toBuffer()).toString('base64');
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'previa-'));
  for (const [idioma, titulo] of Object.entries(versoes)) {
    const html = `<!doctype html><meta charset="utf-8"><style>
      ${fontes}
      *{margin:0;box-sizing:border-box}
      html,body{width:1200px;height:630px;overflow:hidden;background:#111315}
      body{position:relative;font-family:F;color:#f2f3f3}
      img{position:absolute;right:0;top:0;width:500px;height:630px;object-fit:cover;object-position:top}
      .texto{position:absolute;left:72px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}
      .colunas{position:absolute;left:0;bottom:0;width:700px;display:flex;align-items:flex-end;gap:4px}
      u{flex:1;background:linear-gradient(rgb(200 214 216 / .13),rgb(200 214 216 / .03))}
      h1{display:grid;grid-template-columns:repeat(7,78px);justify-items:center;margin-left:-6px;font:700 97px/88px N}
      b{font-weight:700}
      p{margin-top:26px;font-size:46px;font-weight:400;letter-spacing:-.02em}
      .marca{position:absolute;left:72px;bottom:52px;font-size:27px;font-weight:500}
      i{display:inline-block;width:.34em;height:.34em;margin:0 .1em;background:#8fc0b6}
    </style><img src="data:image/jpeg;base64,${foto}">
    <div class="colunas">${colunas}</div><div class="texto"><h1>${nome}</h1><p>${titulo}</p></div><div class="marca">gabriel<i></i>dados</div>`;
    const pagina = path.join(pasta, `${idioma}.html`), print = path.join(pasta, `${idioma}.png`);
    fs.writeFileSync(pagina, html);
    execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=1200,900', `--user-data-dir=${path.join(pasta, 'perfil')}`, `--screenshot=${print}`, pathToFileURL(pagina).href], { stdio: 'ignore', timeout: 40000 });
    const saida = path.join(raiz, `public/previa-${idioma}.jpg`);
    // a janela é mais alta que a imagem (o Chrome corta a página em janelas justas): recorta o que interessa
    await sharp(print).extract({ left: 0, top: 0, width: 2400, height: 1260 }).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(saida);
    console.log(path.basename(saida), Math.round(fs.statSync(saida).size / 1024) + ' KB');
  }
})();
