// Gera a imagem de prévia do link (LinkedIn, WhatsApp etc.) nos dois idiomas: public/previa-pt.jpg e public/previa-en.jpg.
// Usa a foto da capa e a fonte dos títulos, tirada do site já compilado. Rode de novo se a capa, o nome ou a cor mudarem.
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
const regras = [...new Set(compilado.match(/@font-face\{[^}]*\}/g) ?? [])].filter((r) => /font-family:"?Sentient-[0-9a-f]+"?;/.test(r) && r.includes('url('));
if (!regras.length) throw new Error('Fonte não encontrada em dist: rode npm run build antes');
const fontes = regras
  .map((r) => {
    const arquivo = r.match(/url\("?([^")]+)"?\)/)[1];
    const peso = r.match(/font-weight:([^;}]+)/)?.[1] ?? '400';
    return `@font-face{font-family:F;font-weight:${peso};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(raiz, 'dist', arquivo)).toString('base64')})}`;
  })
  .join('');

const versoes = { pt: 'Análise de<br>dados e BI.', en: 'Data analysis<br>and BI.' };

(async () => {
  const foto = (await sharp(path.join(raiz, 'src/assets/gabriel-neon-largo.jpg')).jpeg({ quality: 92 }).toBuffer()).toString('base64');
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'previa-'));
  for (const [idioma, titulo] of Object.entries(versoes)) {
    // a mesma conta da capa (Hero.astro): a foto útil tem 1207 × 1539 e começa em 1400 × 300 na imagem larga
    const html = `<!doctype html><meta charset="utf-8"><style>
      ${fontes}
      *{margin:0;box-sizing:border-box}
      html,body{width:1200px;height:630px;overflow:hidden;background:#0b0c14}
      body{position:relative;font-family:F;color:#f1f3f8;--s:calc(960px/1539)}
      img{position:absolute;left:calc(-70px - 1400*var(--s));top:calc(4px - 300*var(--s));width:calc(4007*var(--s));filter:brightness(.92)}
      .veu{position:absolute;inset:0;background:linear-gradient(90deg,rgb(14 16 28/0) 38%,rgb(14 16 28/.8) 56%,rgb(14 16 28/.92))}
      .texto{position:absolute;left:590px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}
      p{font-size:32px;font-weight:300;color:#c9d0e0;margin-bottom:14px}
      h1{font-size:78px;font-weight:400;line-height:1.03;letter-spacing:-.02em}
      .marca{position:absolute;left:590px;bottom:52px;font-size:27px;font-weight:500}
      i{display:inline-block;width:.34em;height:.34em;margin:0 .1em;background:#ffae70}
    </style><img src="data:image/jpeg;base64,${foto}"><div class="veu"></div>
    <div class="texto"><p>Gabriel Navarro Germano</p><h1>${titulo}</h1></div><div class="marca">gabriel<i></i>dados</div>`;
    const pagina = path.join(pasta, `${idioma}.html`), print = path.join(pasta, `${idioma}.png`);
    fs.writeFileSync(pagina, html);
    execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=1200,900', `--user-data-dir=${path.join(pasta, 'perfil')}`, `--screenshot=${print}`, pathToFileURL(pagina).href], { stdio: 'ignore', timeout: 40000 });
    const saida = path.join(raiz, `public/previa-${idioma}.jpg`);
    // a janela é mais alta que a imagem (o Chrome corta a página em janelas justas): recorta o que interessa
    await sharp(print).extract({ left: 0, top: 0, width: 2400, height: 1260 }).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(saida);
    console.log(path.basename(saida), Math.round(fs.statSync(saida).size / 1024) + ' KB');
  }
})();
