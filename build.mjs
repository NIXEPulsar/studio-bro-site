// Génère le site statique dans dist/ à partir de content.json et des composants de src/.
//   node build.mjs           → construit dist/
//   node build.mjs --serve   → construit, sert sur http://localhost:8080 et reconstruit à chaque modification
// Aucune dépendance : Node 18 ou plus suffit.

import { readFile, writeFile, mkdir, cp, rm, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');

const pages = {
  'index.html': 'index.js',
  'merci/index.html': 'merci.js',
  'mentions-legales/index.html': 'mentions-legales.js',
  '404.html': '404.js'
};

async function build() {
  const t0 = Date.now();
  const content = JSON.parse(await readFile(path.join(root, 'content.json'), 'utf8'));
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await cp(path.join(src, 'assets'), path.join(dist, 'assets'), { recursive: true });
  await cp(path.join(root, 'public'), dist, { recursive: true });

  const v = Date.now(); // contourne le cache des modules en mode --serve
  for (const [out, file] of Object.entries(pages)) {
    const mod = await import(pathToFileURL(path.join(src, 'pages', file)).href + `?v=${v}`);
    const dest = path.join(dist, out);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, mod.default(content));
  }

  const base = content.site.url.replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    ['/', '/mentions-legales/'].map((p) => `  <url><loc>${base}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    `\n</urlset>\n`);
  await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /merci/\n\nSitemap: ${base}/sitemap.xml\n`);
  console.log(`✓ Site généré dans dist/ en ${Date.now() - t0} ms`);
}

await build();

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' };
  const port = Number(process.env.PORT) || 8080;

  createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    // Formulaire en local : on simule l'envoi (en ligne, c'est functions/api/contact.js qui répond).
    if (url.pathname === '/api/contact' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      console.log('\n[formulaire] message reçu en local :\n', body.slice(0, 2000));
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: true }));
    }
    let file = path.join(dist, decodeURIComponent(url.pathname));
    if (!file.startsWith(dist)) { res.writeHead(403); return res.end(); }
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'content-type': types['.html'] });
      res.end(await readFile(path.join(dist, '404.html')));
    }
  }).listen(port, () => console.log(`→ http://localhost:${port}`));

  let timer;
  // Reconstruction dans un processus neuf, pour relire tous les composants modifiés
  const rebuild = () => { clearTimeout(timer); timer = setTimeout(() => execFile(process.execPath, [fileURLToPath(import.meta.url)], (err, out, errOut) => console.log(err ? errOut : out.trim())), 150); };
  watch(src, { recursive: true }, rebuild);
  watch(path.join(root, 'content.json'), rebuild);
}
