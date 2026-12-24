// Script bloccati che aspettano DOMContentLoaded o load: partono dopo il consenso, quando quegli eventi sono già passati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { setup, newPage, settle } from './helpers.mjs';

const require = createRequire(import.meta.url);
let env;
before(async () => (env = await setup()));
after(async () => env?.close());

const blocked = (code, attrs = '') => `<script type="text/plain" data-legal-category="marketing" ${attrs}>${code}</script>`;
const LOG = '<script>window.log=[];const p=(x)=>log.push(x);</script>';

/** Pagina con la scelta già fatta (`stored`) o da fare; i file di `files` sono serviti dallo stesso sito. */
async function open(body, { stored = false, files = {}, head = '' } = {}) {
  const r = await newPage(env, null);
  await r.page.route('**/file/*', async (route) => {
    const f = files[new URL(route.request().url()).pathname.slice(6)];
    if (f?.wait) await new Promise((ok) => setTimeout(ok, f.wait));
    return route.fulfill({ contentType: 'text/javascript', body: f?.body ?? f ?? '' });
  });
  if (stored) await r.page.addInitScript(() => localStorage.setItem('legal-consent', JSON.stringify({ v: '0.1', id: 'a1b2c3d4', at: new Date().toISOString(), policy: '1', categories: { necessary: true, preferences: true, analytics: true, marketing: true } })));
  await r.page.route('**/test-page.html', (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<!doctype html><html lang="it"><head><title>x</title><script>window.legalConsentConfig={policyVersion:'1',categories:['marketing']}</script>${LOG}${head}<script src="/dist/cookie-banner.min.js"></script></head><body>${body}</body></html>`,
  }));
  await r.page.goto(`${env.base}/test-page.html`, { waitUntil: 'load' });
  await settle(r.page, 50);
  return r;
}
const accept = async (page) => {
  await page.click('[data-legal="cookie-banner"] [data-legal-action="accept"]');
  await settle(page, 300);
};
const log = (page) => page.evaluate(() => window.log);
const native = (page) => page.evaluate(() => [Object.hasOwn(window, 'addEventListener'), Object.hasOwn(document, 'addEventListener'), /native code/.test(Object.getOwnPropertyDescriptor(window, 'onload').set)]);

const FORMS = `
  window.onload = () => p('onload');
  addEventListener('load', function (e) { p('load ' + (this === window) + ' ' + e.type + ' ' + (e.target === document)); });
  window.addEventListener('load', { handleEvent() { p('oggetto'); } }, { once: true });
  addEventListener('DOMContentLoaded', () => { p('dcl'); window.addEventListener('load', () => p('annidato')); });
  document.addEventListener('DOMContentLoaded', () => p('dcl2'));
  document.addEventListener('load', () => p('mai'));
  addEventListener('resize', () => p('resize'));
  p('codice');`;
const EXPECTED = ['codice', 'dcl', 'dcl2', 'onload', 'load true load true', 'oggetto', 'annidato'];

test('le forme comuni girano una volta sola dopo il consenso; le funzioni del browser tornano al loro posto', async () => {
  const { page, context, errors } = await open(blocked(FORMS));
  await accept(page);
  assert.deepEqual(await log(page), EXPECTED);
  assert.deepEqual(await native(page), [false, false, true]);
  await page.evaluate(() => dispatchEvent(new Event('resize')));
  assert.equal((await log(page)).at(-1), 'resize', 'gli altri eventi si registrano come sempre');
  assert.deepEqual(errors, []);
  await context.close();
});

test('scelta già fatta: gli script partono intorno a DOMContentLoaded e ogni gestore gira comunque una volta', async () => {
  const { page, context } = await open(blocked(FORMS) + '<img src="/file/lento">', { stored: true, files: { lento: { wait: 400, body: '' } } });
  await settle(page, 700);
  assert.deepEqual((await log(page)).toSorted(), EXPECTED.toSorted());
  assert.deepEqual(await native(page), [false, false, true]);
  await context.close();
});

test('i gestori della pagina già scattati non girano di nuovo, nemmeno con la catena su window.onload', async () => {
  const page0 = `<script>window.onload=()=>p('pagina');addEventListener('load',()=>p('pagina2'));document.addEventListener('DOMContentLoaded',()=>p('pagina3'));</script>`;
  const chain = `var prima = window.onload; window.onload = function () { if (prima) prima(); p('mia'); };`;
  const chain2 = `var prima2 = window.onload; window.onload = function () { if (prima2) prima2(); p('mia2'); };`;
  const { page, context } = await open(page0 + blocked(chain) + blocked(chain2));
  await page.evaluate(() => (window.log = []));
  await accept(page);
  assert.deepEqual(await log(page), ['mia', 'mia2']);
  assert.equal(await page.evaluate(() => String(window.onload)), "()=>p('pagina')");
  await context.close();
});

test('script esterni: il gestore aspetta gli script dopo; un errore non ferma gli altri; signal annullato rispettato', async () => {
  const files = { a: "addEventListener('load', () => p('a ' + window.b)); addEventListener('load', () => { throw new Error('rotto'); });", b: { wait: 200, body: "window.b = 1; const c = new AbortController(); addEventListener('load', () => p('no'), { signal: c.signal }); c.abort(); window.onload = () => p('b');" } };
  const ext = (f) => blocked('', `data-legal-src="/file/${f}"`);
  const { page, context, errors } = await open(ext('a') + ext('b'), { files });
  await accept(page);
  await settle(page, 300);
  assert.deepEqual(await log(page), ['a 1', 'b']);
  assert.deepEqual(errors.map((e) => e.message), ['rotto']);
  assert.deepEqual(await native(page), [false, false, true]);
  await context.close();
});

test('codice della pagina durante l’attivazione: non viene toccato', async () => {
  const { page, context } = await open(blocked('', 'data-legal-src="/file/lento"'), { files: { lento: { wait: 300, body: 'p("lento")' } } });
  await page.click('[data-legal="cookie-banner"] [data-legal-action="accept"]');
  await page.evaluate(() => { addEventListener('load', () => p('pagina')); window.onload = () => p('pagina'); });
  await settle(page, 600);
  assert.deepEqual(await log(page), ['lento']);
  await context.close();
});

for (const v of [1, 3, 4]) {
  test(`jQuery ${v}: $(window).on('load'), più script, spazi dei nomi, one, più eventi insieme`, async () => {
    const files = { jq: readFileSync(require.resolve(`jquery${v}`).replace(/[^\\/]+$/, 'jquery.min.js'), 'utf8') };
    const body = `<script src="/file/jq"></script><script>jQuery(window).on('load', () => p('pagina'));</script>`
      + blocked(`$(window).on('load', function (e) { p('uno ' + (this === window) + ' ' + e.type); }); $(function () { p('ready'); });`)
      + blocked(`jQuery(window).on('load.mio resize', () => p('due')); jQuery(window).one('load', () => p('tre'));${v === 1 ? " $(window).load(() => p('quattro'));" : ''}`);
    const { page, context, errors } = await open(body, { files });
    await page.evaluate(() => (window.log = []));
    await accept(page);
    assert.deepEqual((await log(page)).toSorted(), ['uno true load', 'ready', 'due', 'tre', ...(v === 1 ? ['quattro'] : [])].toSorted());
    await page.evaluate(() => dispatchEvent(new Event('resize')));
    assert.equal((await log(page)).filter((x) => x === 'due').length, 2);
    assert.deepEqual(errors, []);
    await context.close();
  });
}

test('codice già adattato dai pacchetti backend: nessuna doppia chiamata', async () => {
  const code = `(function(e,f){"loading"===document.readyState?document.addEventListener(e,f):f.call(document,new Event(e))})("DOMContentLoaded",()=>p('dcl'));(function(e,f){"complete"===document.readyState?f.call(window,new Event(e)):window.addEventListener(e,f)})("load",()=>p('load'));`;
  for (const stored of [false, true]) {
    const { page, context } = await open(blocked(code), { stored });
    if (!stored) await accept(page);
    assert.deepEqual(await log(page), ['dcl', 'load']);
    await context.close();
  }
});
