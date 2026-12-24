// Casi che rompevano il banner: più schede, navigazioni che cambiano il <body>, storage bloccato, Trusted Types, categorie
// scritte male, script che non partono, configurazione ostile. Ogni test fallisce sulla 0.23.0 del 14/12/2026.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, pageWith, newPage, settle } from './helpers.mjs';

let env;
before(async () => (env = await setup()));
after(async () => env?.close());

const banner = '[data-legal="cookie-banner"]';
const prefs = '[data-legal="cookie-preferences"]';
const CATS = { categories: ['analytics', 'marketing'] };
const click = (page, action, root = banner) => page.click(`${root} [data-legal-action="${action}"]`);
const consent = (page) => page.evaluate(() => window.legalConsent.get());
const inline = (code, cat = 'analytics', extra = '') => `<script type="text/plain" data-legal-category="${cat}" ${extra}>${code}</script>`;

/** Pagina con header propri, sullo stesso host delle demo. */
async function served(html, headers = {}, setupPage) {
  const r = await newPage(env, null);
  await setupPage?.(r);
  await r.page.route('**/test-page.html', (route) => route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', ...headers }, body: html }));
  await r.page.goto(env.base + '/test-page.html', { waitUntil: 'load' });
  return r;
}

test('più schede: la scelta fatta in una vale nelle altre, revoca compresa, senza ricaricarle', async () => {
  const opts = { config: { ...CATS, googleConsentMode: true }, body: `${inline('window.ran = true;')}<iframe data-legal-category="marketing" data-legal-src="/demo/privacy.html" title="Video"></iframe>` };
  const a = await pageWith(env, opts);
  const b = await a.context.newPage();
  await b.route('**/test-page.html', async (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: await a.page.evaluate(() => fetch('/test-page.html').then((r) => r.text())) }));
  await b.goto(env.base + '/test-page.html');
  assert.equal(await b.locator(banner).isVisible(), true);
  await b.evaluate(() => {
    window.same = true;
    window.seen = [];
    document.addEventListener('legal:consent', (e) => window.seen.push(e.detail.categories.marketing));
  });
  await click(a.page, 'accept');
  await b.waitForFunction(() => window.ran === true && document.querySelector('iframe').src.endsWith('/demo/privacy.html'));
  assert.equal(await b.locator(banner).isVisible(), false);

  await a.page.evaluate(() => window.legalConsent.set({ analytics: false, marketing: false }));
  await b.waitForFunction(() => window.legalConsent.has('marketing') === false && document.querySelector('iframe').getAttribute('src') === 'about:blank');
  assert.deepEqual(await b.evaluate(() => [window.same, window.seen]), [true, [true, false]]);
  const last = await b.evaluate(() => Array.from(window.dataLayer.at(-1))[2].ad_storage);
  assert.equal(last, 'denied');
  await a.context.close();
});

test('navigazione che sostituisce il <body> (Turbo, Astro): banner e stile tornano, la copia in cache non si duplica', async () => {
  const { page, context } = await pageWith(env, { config: CATS });
  const swap = (html) => page.evaluate((h) => {
    document.querySelector('style[data-lc-style]').remove();
    const old = document.body.cloneNode(true);
    const body = document.createElement('body');
    body.innerHTML = h;
    document.body.replaceWith(body);
    window.cached = old;
  }, html);
  await swap('<h1>Seconda</h1><iframe data-legal-category="marketing" data-legal-src="/demo/privacy.html" title="Video"></iframe>');
  await page.waitForSelector(`${banner}:visible`);
  assert.equal(await page.locator('style[data-lc-style]').count(), 1);
  assert.equal(await page.locator('.lc-ph').count(), 1);
  // Pagina ripresentata dalla cache: contiene copie di banner e segnaposto.
  await page.evaluate(() => (window.copy = document.body.cloneNode(true)));
  await page.evaluate(() => document.body.replaceWith(window.copy));
  await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate((s) => s.map((x) => document.querySelectorAll(x).length), [banner, prefs, '.lc-ph', '.lc-reopen']), [1, 1, 1, 1]);
  await click(page, 'accept');
  await settle(page, 100);
  assert.equal(await page.locator('iframe').isVisible(), true, "l'iframe copiato torna visibile");
  await swap('<h1>Terza</h1>');
  await page.waitForSelector('.lc-reopen:visible');
  await page.click('.lc-reopen');
  assert.equal(await page.locator(prefs).isVisible(), true, 'le preferenze si aprono ancora');
  await context.close();
});

test('iframe con sandbox senza origine: cookie e localStorage vietati, il banner funziona lo stesso', async () => {
  const { page, context, errors } = await pageWith(env, { config: CATS });
  // Codice in linea: da un'origine opaca Chrome non lascia caricare file da 127.0.0.1.
  const code = await page.evaluate(() => fetch('/dist/cookie-banner.min.js').then((r) => r.text()));
  await page.route('**/chiuso.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><body><script>window.legalConsentConfig={policyVersion:'1',categories:['analytics']}</script><script>${code}</script>${inline('window.ran=1')}` }));
  await page.evaluate(() => {
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts');
    f.name = 'chiuso';
    f.src = '/chiuso.html';
    document.body.append(f);
  });
  await page.frameLocator('iframe[name="chiuso"]').locator(banner).waitFor();
  const frame = page.frame({ name: 'chiuso' });
  await frame.evaluate(() => document.querySelector('[data-legal="cookie-banner"] [data-legal-action="accept"]').click());
  await frame.waitForFunction(() => window.ran === 1);
  assert.deepEqual(errors, []);
  await context.close();
});

test('uno script con attributi strani o che non parte non ferma quelli dopo', async () => {
  const { page, context } = await pageWith(env, {
    config: CATS,
    body: `<script type="text/plain" data-legal-category="analytics" @click="x" "rotto" data-legal-src="/non-esiste.js"></script>${inline('throw new Error("mio")')}${inline('window.ran = true;')}`,
  });
  await click(page, 'accept');
  await page.waitForFunction(() => window.ran === true);
  await context.close();
});

test("Trusted Types: con la policy «sitoanorma» gli script partono, senza no e l'errore è in console", async () => {
  const html = `<!doctype html><html lang="it"><head><script>window.legalConsentConfig={policyVersion:'1',categories:['analytics']}</script><script src="/dist/cookie-banner.min.js"></script></head><body>${inline('window.ran=1')}<script type="text/plain" data-legal-category="analytics" data-legal-src="/x.js"></script></body></html>`;
  const run = async (allowed) => {
    const logs = [];
    const r = await served(html, { 'content-security-policy': `require-trusted-types-for 'script'; trusted-types ${allowed}` }, async ({ page }) => {
      page.on('console', (m) => logs.push(m.text()));
      await page.route('**/x.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.ext=1' }));
    });
    await click(r.page, 'accept');
    await r.page.waitForTimeout(300);
    const out = await r.page.evaluate(() => [window.ran, window.ext]);
    await r.context.close();
    return { out, logs };
  };
  assert.deepEqual((await run('sitoanorma')).out, [1, 1]);
  const no = await run('altra');
  assert.deepEqual(no.out, [undefined, undefined]);
  assert.ok(no.logs.some((l) => l.includes('Trusted Types')));
});

test('segnaposto con categoria scritta male: il clic non accetta tutto', async () => {
  const { page, context } = await pageWith(env, { config: CATS, body: '<iframe data-legal-category="social" data-legal-src="/demo/privacy.html" title="Video"></iframe>' });
  await page.evaluate(() => document.querySelector('.lc-ph [data-legal-action="accept"]').click());
  assert.equal(await consent(page), null);
  assert.equal(await page.locator(prefs).isVisible(), true);
  await context.close();
});

test('policyVersion numerica: la scelta resta valida dopo il ricaricamento', async () => {
  const { page, context } = await pageWith(env, { config: { ...CATS, policyVersion: 20261201, maxAgeMonths: '6' } });
  await click(page, 'reject');
  await page.reload();
  assert.equal((await consent(page)).policy, '20261201');
  assert.equal(await page.locator(banner).isVisible(), false);
  await context.close();
});

test('versione della policy letta dalla dichiarazione nel <body>: Consent Mode riceve la scelta salvata', async () => {
  const saved = { v: '0.1', id: 'x', at: new Date().toISOString(), policy: 'p1', categories: { necessary: true, preferences: false, analytics: true, marketing: false } };
  const html = `<!doctype html><html lang="it"><head><script>localStorage.setItem('legal-consent', ${JSON.stringify(JSON.stringify(saved))});window.legalConsentConfig={categories:['analytics'],googleConsentMode:true}</script><script src="/dist/cookie-banner.min.js"></script></head><body><script type="application/json" data-legal="cookie-declaration">{"v":"0.1","updated":"p1","services":[]}</script></body></html>`;
  const r = await served(html);
  assert.equal(await r.page.evaluate(() => window.legalConsent.has('analytics')), true);
  assert.equal(await r.page.evaluate(() => window.dataLayer.map((x) => Array.from(x)).findLast((x) => x[0] === 'consent')[2].analytics_storage), 'granted');
  await r.context.close();
});

test('configurazione ostile: niente link javascript:, testi mai interpretati come HTML', async () => {
  const bad = 'javascript:window.xss=1';
  const { page, context } = await pageWith(env, {
    config: { cookiePolicyUrl: bad, privacyPolicyUrl: ' JavaScript:window.xss=1', texts: { title: '<img src=x onerror=window.xss=1>' }, services: [{ id: 'a', name: '<b>x</b>', category: 'marketing', policy: 'java\nscript:window.xss=1' }] },
  });
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('.lc a')].filter((a) => a.protocol === 'javascript:').length), 0);
  assert.equal(await page.locator(`${banner} img`).count(), 0);
  assert.equal(await page.evaluate(() => window.xss), undefined);
  await context.close();
});

test('sulla pagina della cookie policy il banner non blocca la lettura', async () => {
  const open = await pageWith(env, { config: { ...CATS, cookiePolicyUrl: '/test-page.html' }, body: '<div style="height:3000px"></div>' });
  assert.equal(await open.page.locator(banner).getAttribute('aria-modal'), 'false');
  assert.notEqual(await open.page.evaluate(() => document.documentElement.style.overflow), 'hidden');
  await open.context.close();
  const other = await pageWith(env, { config: CATS });
  assert.equal(await other.page.locator(banner).getAttribute('aria-modal'), 'true');
  await other.context.close();
});

test('revoca: la memoria del browser dichiarata si cancella; i cookie riscritti prima del ricaricamento anche', async () => {
  const services = [
    { id: 'hj', name: 'Hotjar', category: 'analytics', cookies: [{ name: 'hj_*', duration: '1 anno', type: 'localStorage' }, { name: '_hj', duration: '1 anno' }] },
    { id: 'ok', name: 'Altro', category: 'marketing', cookies: [{ name: 'tenuto', duration: '1 anno' }] },
  ];
  const { page, context } = await pageWith(env, { config: { services } });
  await click(page, 'accept');
  await page.evaluate(() => {
    localStorage.setItem('hj_1', 'x');
    localStorage.setItem('mio', 'x');
    document.cookie = 'tenuto=1; path=/';
    addEventListener('pagehide', () => (document.cookie = '_hj=di nuovo; path=/'));
  });
  await Promise.all([page.waitForNavigation(), page.evaluate(() => window.legalConsent.set({ analytics: false }))]);
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('hj_1'), localStorage.getItem('mio'), /_hj=/.test(document.cookie), /tenuto=1/.test(document.cookie)]), [null, 'x', false, true]);
  await context.close();
});

test('comando data-legal-action dentro uno shadow DOM aperto; iframe tolto dalla pagina: il segnaposto sparisce', async () => {
  const { page, context } = await pageWith(env, { config: CATS, body: '<div id="host"></div><div id="box"><iframe data-legal-category="marketing" data-legal-src="/demo/privacy.html" title="V"></iframe></div>' });
  await page.evaluate(() => {
    document.getElementById('host').attachShadow({ mode: 'open' }).innerHTML = '<button data-legal-action="reject"><span>No</span></button>';
    document.getElementById('host').shadowRoot.querySelector('span').click();
  });
  assert.equal((await consent(page)).categories.marketing, false);
  await page.evaluate(() => document.querySelector('#box iframe').remove());
  await page.waitForFunction(() => !document.querySelector('.lc-ph'));
  await context.close();
});

test('reset senza ricaricare: chi ascolta legal:ready sa che la scelta non c’è più', async () => {
  const { page, context } = await pageWith(env, { config: { ...CATS, reloadOnRevoke: false } });
  await click(page, 'accept');
  const seen = await page.evaluate(() => {
    const out = [];
    document.addEventListener('legal:ready', (e) => out.push(e.detail));
    window.legalConsent.reset();
    return out;
  });
  assert.deepEqual(seen, [null]);
  await context.close();
});

test('legalConsent.set nel <head>, prima che esista il <body>', async () => {
  const { page, context, errors } = await pageWith(env, { config: CATS, head: '<script>window.legalConsent.set({ analytics: true });</script>', body: inline('window.ran = true;') });
  await page.waitForFunction(() => window.ran === true);
  assert.deepEqual(errors, []);
  assert.equal(await page.locator(banner).isVisible(), false);
  await context.close();
});

test('data-legal-src con javascript:, data: o blob: resta bloccato anche dopo il consenso', async () => {
  const bad = ['javascript:parent.hacked=1', ' java\tscript:parent.hacked=1', 'JavaScript:parent.hacked=1', 'data:text/html,<script>parent.hacked=1</script>', 'blob:https://x.example/1'];
  const esc = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\t/g, '&#9;');
  const body = bad.map((v) => `<iframe class="bad" title="X" data-legal-category="marketing" data-legal-src="${esc(v)}"></iframe>`).join('')
    + `<script type="text/plain" data-legal-category="marketing" data-legal-src="data:text/javascript,window.hacked=2"></script>`
    + '<iframe id="buono" title="Y" data-legal-category="marketing" data-legal-src="/demo/privacy.html"></iframe>';
  const { page, context } = await pageWith(env, { config: CATS, body });
  await click(page, 'accept');
  await page.waitForFunction(() => document.getElementById('buono').hasAttribute('data-legal-activated'));
  await settle(page, 300);
  assert.deepEqual(await page.evaluate(() => [window.hacked, document.querySelectorAll('.bad[src], .bad[data-legal-activated], script[data-legal-activated][data-legal-category="marketing"]').length]), [undefined, 0]);
  await context.close();
});

test('storage[] della dichiarazione: la revoca cancella le chiavi', async () => {
  const services = [{ id: 'x', name: 'X', category: 'marketing', storage: [{ type: 'localStorage', name: 'x_*' }] }];
  const { page, context } = await pageWith(env, { config: { services, policyVersion: 'v3' } });
  assert.equal(await page.evaluate(() => 'updated' in JSON.parse(document.querySelector('[data-legal="cookie-declaration"]').textContent)), false);
  await click(page, 'accept');
  await page.evaluate(() => localStorage.setItem('x_1', '1'));
  await page.evaluate(() => window.legalConsent.set({ marketing: false }));
  await page.waitForFunction(() => localStorage.getItem('x_1') === null);
  await context.close();
});
