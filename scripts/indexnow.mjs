// Notifica a IndexNow (Bing e partner) gli URL del sito. Uso: node scripts/indexnow.mjs [--dry]
// La chiave è il file public/<chiave>.txt (pubblico per progetto del protocollo).
import { readdirSync, readFileSync } from 'node:fs';
const HOST = 'eddigitalagency.it';
const keyFile = readdirSync(new URL('../public/', import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('chiave IndexNow mancante in public/');
const key = readFileSync(new URL('../public/' + keyFile, import.meta.url), 'utf8').trim();
const urls = new Set();
for (const sm of ['sitemap-0.xml', 'blog-sitemap.xml', 'progetti-sitemap.xml']) {
  const xml = await (await fetch(`https://${HOST}/${sm}`)).text();
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) if (new URL(m[1]).host === HOST) urls.add(m[1]);
}
console.log(`${urls.size} URL`);
if (process.argv.includes('--dry')) process.exit(0);
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList: [...urls] }),
});
console.log('IndexNow:', r.status);
