import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  throw new Error('dist/index.html is missing. Run the Vite build before packaging.');
}

let html = fs.readFileSync(indexPath, 'utf8');

const stylesheetPattern = /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
html = html.replace(stylesheetPattern, (tag, href) => {
  if (/^https?:\/\//i.test(href)) return '';
  const assetPath = path.join(distDir, href.replace(/^[./\\]+/, '').replace(/\//g, path.sep));
  if (!fs.existsSync(assetPath)) return tag;
  return `<style>${fs.readFileSync(assetPath, 'utf8')}</style>`;
});

const scriptPattern = /<script\b[^>]*src=["']([^"']+)["'][^>]*><\/script>/gi;
html = html.replace(scriptPattern, (tag, src) => {
  const assetPath = path.join(distDir, src.replace(/^[./\\]+/, '').replace(/\//g, path.sep));
  if (!fs.existsSync(assetPath)) return tag;
  const code = fs.readFileSync(assetPath, 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">${code}</script>`;
});

html = html
  .replace(/<link\b[^>]*(?:fonts\.googleapis|fonts\.gstatic)[^>]*>/gi, '')
  .replace(
    /<head>/i,
    '<head>\n    <meta name="application-name" content="Pixel Thief" />'
  );

const logoPath = path.join(root, 'public', 'pixel-thief-logo.svg');
if (fs.existsSync(logoPath)) {
  const logoData = Buffer.from(fs.readFileSync(logoPath)).toString('base64');
  html = html.replace(
    /href=["'][^"']*pixel-thief-logo\.svg["']/g,
    `href="data:image/svg+xml;base64,${logoData}"`
  );
  html = html.replace(
    /content=["'][^"']*pixel-thief-logo\.svg["']/g,
    `content="data:image/svg+xml;base64,${logoData}"`
  );
  html = html.replaceAll(
    '/pixel-thief-logo.svg',
    `data:image/svg+xml;base64,${logoData}`
  );
}

const appIconPath = path.join(root, 'public', 'pixel-thief-logo.png');
if (fs.existsSync(appIconPath)) {
  const appIconData = Buffer.from(fs.readFileSync(appIconPath)).toString('base64');
  html = html.replaceAll(
    '/pixel-thief-logo.png',
    `data:image/png;base64,${appIconData}`
  );
}

const heroPath = path.join(root, 'public', 'pixel-thief-logo.jpg');
if (fs.existsSync(heroPath)) {
  const heroData = Buffer.from(fs.readFileSync(heroPath)).toString('base64');
  html = html.replaceAll('/pixel-thief-logo.jpg', `data:image/jpeg;base64,${heroData}`);
}

const embeddedPixelArt = [
  'props/bookshelf.svg',
  'props/cabinet.svg',
  'props/crate_stack.svg',
  'props/curtain.svg',
  'props/desk.svg',
  'props/display_case.svg',
  'props/plant.svg',
  'props/sofa.svg',
  'tiles/floor_marble.svg',
  'tiles/floor_vault.svg',
  'tiles/floor_wood.svg',
  'tiles/wall.svg',
  'tiles/sidewalk.svg',
];
for (const relativePath of embeddedPixelArt) {
  const assetPath = path.join(root, 'public', 'assets', 'pixel', relativePath);
  if (!fs.existsSync(assetPath)) continue;
  const assetData = Buffer.from(fs.readFileSync(assetPath)).toString('base64');
  html = html.replaceAll(
    `/assets/pixel/${relativePath}`,
    `data:image/svg+xml;base64,${assetData}`
  );
}

const outputName = 'PixelThief.html';
fs.writeFileSync(path.join(distDir, outputName), html);
console.log(`Created standalone game: ${outputName}`);
