// Server locale delle demo (solo sviluppo e test). Nessuna dipendenza.
//
//   node demo/server.mjs [porta]      → http://127.0.0.1:8890/demo/
//
// Risponde anche con tracker finti quando la richiesta arriva per un dominio di terze parti (Host), così uno scanner
// avviato con --host-resolver-rules="MAP * 127.0.0.1:<porta>" resta offline. "/" su qualunque altro host = demo/index.html.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };

/** Risposte finte dei tracker: scrivono cookie di tracciamento come i veri (stessi nomi). */
export const FAKE_TRACKERS = {
  'www.googletagmanager.com': { type: 'text/javascript', body: "document.cookie='_ga=GA1.1.111.222; path=/; max-age=63072000';document.cookie='_ga_DEMO000000=GS1.1.1; path=/; max-age=63072000';new Image().src='https://region1.google-analytics.com/g/collect?v=2&tid=G-DEMO000000&en=page_view';" },
  'connect.facebook.net': { type: 'text/javascript', body: "document.cookie='_fbp=fb.1.111.222; path=/; max-age=7776000';new Image().src='https://www.facebook.com/tr?id=000000000000000&ev=PageView';" },
  'static.hotjar.com': { type: 'text/javascript', body: "document.cookie='_hjSessionUser_0=demo; path=/; max-age=31536000';document.cookie='_hjSession_0=demo; path=/; max-age=1800';" },
  'www.youtube.com': { type: 'text/html', body: '<!doctype html><title>YouTube (finto)</title><p>Video finto</p>', cookie: 'VISITOR_INFO1_LIVE=demo; Path=/; Max-Age=15552000; SameSite=None; Secure' },
  'www.google.com': { type: 'text/html', body: '<!doctype html><title>Maps (finto)</title><p>Mappa finta</p>', cookie: 'NID=demo; Path=/; Max-Age=15552000; SameSite=None; Secure' },
  'region1.google-analytics.com': { type: 'image/gif', body: '' },
  'www.facebook.com': { type: 'image/gif', body: '' },
};

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** Registro dei consensi della demo (in memoria): POST /demo/consent-log aggiunge, GET lo restituisce. */
export const RECORDS = [];

export function startServer(port = 0, host = '127.0.0.1') {
  const server = createServer(async (req, res) => {
    const hostHeader = String(req.headers.host || '');
    const hostname = hostHeader.replace(/:\d+$/, '');
    const fake = FAKE_TRACKERS[hostname];
    if (fake) {
      const headers = { 'content-type': fake.type, 'cache-control': 'no-store' };
      if (fake.cookie) headers['set-cookie'] = fake.cookie;
      res.writeHead(200, headers).end(fake.body);
      return;
    }
    if (req.url?.startsWith('/demo/consent-log')) {
      if (req.method === 'POST') {
        let raw = '';
        for await (const chunk of req) raw += chunk;
        try {
          RECORDS.push(JSON.parse(raw));
          res.writeHead(204).end();
        } catch {
          res.writeHead(400).end();
        }
      } else res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(RECORDS));
      return;
    }
    let path = decodeURIComponent(new URL(req.url || '/', 'http://x').pathname);
    if (path === '/') {
      if (LOCAL.test(hostHeader)) return void res.writeHead(302, { location: '/demo/' }).end();
      path = '/demo/index.html';
    }
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(normalize(ROOT)) || file.includes(`${sep}node_modules${sep}`)) return void res.writeHead(403).end();
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('404');
    }
  });
  return new Promise((resolve) => server.listen(port, host, () => resolve(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const port = Number(process.argv[2] || 8890);
  const server = await startServer(port);
  console.log(`Demo su http://127.0.0.1:${server.address().port}/demo/ (Ctrl+C per fermare)`);
}
