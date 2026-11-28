// Blocco vero: richieste e cookie prima del consenso, dopo il rifiuto, dopo l'accettazione, scelte granulari, revoca.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, settle, TRACKER_HOSTS } from './helpers.mjs';

let env;
before(async () => (env = await setup()));
after(async () => env?.close());

const banner = '[data-legal="cookie-banner"]';
const prefs = '[data-legal="cookie-preferences"]';
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('legal-consent') || 'null'));

test('prima del consenso: nessuna richiesta esterna, nessun cookie, embed sostituiti dal segnaposto', async () => {
  const { page, context, external, otherCookies, errors } = await newPage(env);
  await settle(page, 800);
  assert.deepEqual(external, [], 'nessuna richiesta fuori dal sito (neanche del banner)');
  assert.deepEqual(await otherCookies(), []);
  assert.deepEqual((await context.cookies()).map((c) => c.name), [], 'neanche legal_consent prima di una scelta');
  assert.ok(await page.isVisible(banner));
  assert.equal(await page.getAttribute(banner, 'role'), 'dialog');
  // iframe senza src, nascosti, con segnaposto
  const frames = await page.$$eval('iframe[data-legal-category]', (fs) => fs.map((f) => ({ src: f.getAttribute('src'), hidden: f.hidden })));
  assert.deepEqual(frames, [{ src: null, hidden: true }, { src: null, hidden: true }]);
  assert.equal(await page.locator('.lc-ph').count(), 2);
  assert.match(await page.locator('.lc-ph').first().innerText(), /YouTube/);
  // script ancora inerti
  assert.equal(await page.locator('script[type="text/plain"][data-legal-category]').count(), 4);
  // Consent Mode v2: default negato già nel dataLayer
  const dl = await page.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)));
  assert.deepEqual(dl[0].slice(0, 2), ['consent', 'default']);
  assert.equal(dl[0][2].analytics_storage, 'denied');
  assert.equal(dl[0][2].ad_storage, 'denied');
  assert.equal(dl[0][2].ad_user_data, 'denied');
  assert.equal(dl[0][2].ad_personalization, 'denied');
  // dichiarazione generata dalla configurazione
  const decl = await page.$eval('script[type="application/json"][data-legal="cookie-declaration"]', (s) => JSON.parse(s.textContent));
  assert.equal(decl.v, '0.1');
  assert.equal(decl.updated, '2026-11-01');
  assert.deepEqual(decl.services.map((s) => s.id), ['google-analytics', 'hotjar', 'meta-pixel', 'youtube', 'google-maps']);
  assert.deepEqual(errors, []);
  await context.close();
});

test('Rifiuta: niente richieste né cookie di tracciamento, anche dopo il ricaricamento', async () => {
  const { page, context, external, otherCookies } = await newPage(env);
  await page.click(`${banner} [data-legal-action="reject"]`);
  await settle(page);
  assert.ok(!(await page.isVisible(banner)));
  const s = await stored(page);
  assert.deepEqual(s.categories, { necessary: true, preferences: false, analytics: false, marketing: false });
  assert.equal(s.policy, '2026-11-01');
  assert.equal(s.v, '0.1');
  const cookie = (await context.cookies()).find((c) => c.name === 'legal_consent');
  assert.ok(cookie, 'cookie legal_consent');
  assert.equal(cookie.sameSite, 'Lax');
  assert.deepEqual(JSON.parse(decodeURIComponent(cookie.value)), s);
  const days = (cookie.expires * 1000 - Date.now()) / 86400000;
  assert.ok(days > 178 && days < 186, `durata ~6 mesi (${days})`);
  await page.reload();
  await settle(page, 800);
  assert.ok(!(await page.isVisible(banner)), 'la scelta resta');
  assert.ok(await page.isVisible('.lc-reopen'), 'comando per riaprire visibile');
  assert.deepEqual(external, []);
  assert.deepEqual(await otherCookies(), []);
  await context.close();
});

test('la X del banner equivale a Rifiuta', async () => {
  const { page, context, external, otherCookies } = await newPage(env);
  await page.click(`${banner} [data-legal-action="close"]`);
  await settle(page);
  assert.deepEqual((await stored(page)).categories, { necessary: true, preferences: false, analytics: false, marketing: false });
  assert.deepEqual(external, []);
  assert.deepEqual(await otherCookies(), []);
  await context.close();
});

test('Accetta: partono GA4, Hotjar, Meta, YouTube e Maps; Consent Mode aggiornato', async () => {
  const { page, context, hosts, otherCookies } = await newPage(env);
  const events = page.evaluate(() => new Promise((r) => document.addEventListener('legal:consent', (e) => r(e.detail), { once: true })));
  await page.click(`${banner} [data-legal-action="accept"]`);
  const detail = await events;
  assert.deepEqual(detail.categories, { necessary: true, preferences: true, analytics: true, marketing: true });
  await settle(page, 800);
  for (const h of TRACKER_HOSTS) assert.ok(hosts().includes(h), `richiesta a ${h}`);
  const names = (await otherCookies()).map((c) => c.split('@')[0]);
  for (const n of ['_ga', '_fbp', '_hjSessionUser_0']) assert.ok(names.includes(n), `cookie ${n}`);
  assert.equal(await page.locator('.lc-ph').count(), 0, 'segnaposto tolti');
  assert.equal(await page.getAttribute('iframe[data-legal-service="youtube"]', 'src'), 'https://www.youtube.com/embed/aqz-KE-bpKQ');
  // script ricreati con il tipo vero, nell'ordine del documento
  assert.equal(await page.locator('script[type="text/plain"][data-legal-category]').count(), 0);
  const update = await page.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)).find((a) => a[0] === 'consent' && a[1] === 'update'));
  assert.equal(update[2].analytics_storage, 'granted');
  assert.equal(update[2].ad_storage, 'granted');
  const order = await page.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)[0]));
  assert.ok(order.indexOf('consent') < order.indexOf('js'), 'consent prima di gtag("js")');
  await context.close();
});

test('scelta granulare: solo Statistiche; poi il segnaposto accetta solo la sua categoria', async () => {
  const { page, context, hosts } = await newPage(env);
  await page.click(`${banner} [data-legal-action="settings"]`);
  assert.ok(await page.isVisible(prefs));
  // nessuna casella già spuntata, tranne necessary disabilitata
  const boxes = await page.$$eval(`${prefs} input[data-legal-category]`, (bs) => bs.map((b) => [b.getAttribute('data-legal-category'), b.checked, b.disabled]));
  assert.deepEqual(boxes, [
    ['necessary', true, true],
    ['preferences', false, false],
    ['analytics', false, false],
    ['marketing', false, false],
  ]);
  await page.check(`${prefs} input[data-legal-category="analytics"]`);
  await page.click(`${prefs} [data-legal-action="save"]`);
  await settle(page, 800);
  assert.ok(!(await page.isVisible(prefs)));
  assert.ok(hosts().includes('www.googletagmanager.com'));
  assert.ok(hosts().includes('static.hotjar.com'));
  for (const h of ['connect.facebook.net', 'www.youtube.com', 'www.google.com']) assert.ok(!hosts().includes(h), `niente ${h}`);
  // il segnaposto della mappa (preferences) accetta solo quella categoria
  const mapPh = page.locator('.lc-ph[data-legal-placeholder="google-maps"]');
  await mapPh.getByRole('button', { name: /Funzionalità/ }).click();
  await settle(page);
  assert.ok(hosts().includes('www.google.com'));
  assert.ok(!hosts().includes('www.youtube.com'), 'YouTube resta bloccato');
  assert.ok(!hosts().includes('connect.facebook.net'), 'Meta resta bloccato');
  assert.deepEqual((await stored(page)).categories, { necessary: true, preferences: true, analytics: true, marketing: false });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-legal-service')), 'google-maps', 'focus sull\'embed appena attivato');
  await context.close();
});

test('reopen e revoca: le preferenze mostrano la scelta, la revoca ricarica e cancella i cookie dichiarati', async () => {
  const { page, context, otherCookies, external } = await newPage(env);
  await page.click(`${banner} [data-legal-action="accept"]`);
  await settle(page, 800);
  assert.ok((await otherCookies()).some((c) => c.startsWith('_ga@')));
  await page.click('.lc-reopen');
  assert.ok(await page.isVisible(prefs));
  const checked = await page.$$eval(`${prefs} input[data-legal-category]`, (bs) => bs.map((b) => b.checked));
  assert.deepEqual(checked, [true, true, true, true]);
  external.length = 0;
  const nav = page.waitForEvent('load');
  await page.click(`${prefs} [data-legal-action="reject"]`);
  await nav;
  await settle(page, 800);
  assert.deepEqual(external, [], 'dopo la revoca e il ricaricamento nessuna richiesta');
  const first = (await otherCookies()).filter((c) => /^(_ga|_ga_DEMO000000|_fbp|_hjSessionUser_0|_hjSession_0)@/.test(c));
  assert.deepEqual(first, [], 'cookie di prima parte dichiarati cancellati');
  assert.ok(!(await page.isVisible(banner)));
  await context.close();
});

test('versione della policy cambiata o scelta più vecchia di 6 mesi: il banner torna', async () => {
  const { page, context } = await newPage(env);
  const put = (s) => page.evaluate((v) => localStorage.setItem('legal-consent', JSON.stringify(v)), s);
  const base = { v: '0.1', id: 'x', categories: { necessary: true, preferences: false, analytics: true, marketing: false } };
  await put({ ...base, at: new Date().toISOString(), policy: '2026-11-01' });
  await page.reload();
  assert.ok(!(await page.isVisible(banner)), 'scelta valida');
  await put({ ...base, at: new Date().toISOString(), policy: '2026-01-01' });
  await page.reload();
  assert.ok(await page.isVisible(banner), 'policy cambiata');
  const old = new Date();
  old.setMonth(old.getMonth() - 7);
  await put({ ...base, at: old.toISOString(), policy: '2026-11-01' });
  await page.reload();
  assert.ok(await page.isVisible(banner), 'oltre 6 mesi');
  await context.close();
});

test('API window.legalConsent: get, set, has, open, reset', async () => {
  const { page, context, hosts } = await newPage(env);
  assert.equal(await page.evaluate(() => window.legalConsent.get()), null);
  const s = await page.evaluate(() => window.legalConsent.set({ marketing: true }));
  assert.deepEqual(s.categories, { necessary: true, preferences: false, analytics: false, marketing: true });
  await settle(page);
  assert.ok(hosts().includes('connect.facebook.net'));
  assert.ok(!hosts().includes('www.googletagmanager.com'));
  assert.equal(await page.evaluate(() => window.legalConsent.has('marketing')), true);
  assert.equal(await page.evaluate(() => window.legalConsent.has('analytics')), false);
  await page.evaluate(() => window.legalConsent.open());
  assert.ok(await page.isVisible(prefs));
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible(prefs)));
  const nav = page.waitForEvent('load');
  await page.evaluate(() => window.legalConsent.reset());
  await nav;
  assert.equal(await page.evaluate(() => window.legalConsent.get()), null);
  assert.ok(await page.isVisible(banner));
  await context.close();
});

test('markup già nella pagina (render: never): il banner usa i comandi del sito', async () => {
  const { page, context, hosts, external, otherCookies } = await newPage(env, '/demo/markup.html');
  await settle(page);
  assert.deepEqual(external, []);
  assert.equal(await page.locator('[data-legal="cookie-banner"]').count(), 1, 'nessun banner aggiunto');
  assert.equal(await page.locator('.lc-reopen').count(), 0);
  assert.ok(await page.isVisible('.my-banner'));
  await page.click('.my-banner [data-legal-action="settings"]');
  assert.ok(await page.isVisible('.my-prefs'));
  assert.equal(await page.isChecked('.my-prefs input[data-legal-category="analytics"]'), false);
  await page.check('.my-prefs input[data-legal-category="analytics"]');
  await page.click('.my-prefs [data-legal-action="save"]');
  await settle(page, 800);
  assert.ok(!(await page.isVisible('.my-banner')));
  assert.ok(!(await page.isVisible('.my-prefs')));
  assert.ok(hosts().includes('www.googletagmanager.com'));
  assert.ok(!hosts().includes('www.youtube.com'));
  assert.equal((await stored(page)).policy, '2026-11-01', 'versione dalla dichiarazione');
  // reopen del sito nel footer
  await page.click('footer [data-legal-action="reopen"]');
  assert.ok(await page.isVisible('.my-prefs'));
  assert.equal(await page.isChecked('.my-prefs input[data-legal-category="analytics"]'), true);
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible('.my-prefs')));
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-legal-action')), 'reopen', 'focus torna al comando del sito');
  // rifiuto dalle preferenze: niente marketing, cookie dichiarati di analytics cancellati
  await page.click('footer [data-legal-action="reopen"]');
  const nav = page.waitForEvent('load');
  await page.click('.my-prefs [data-legal-action="reject"]');
  await nav;
  assert.deepEqual((await otherCookies()).filter((c) => c.startsWith('_ga')), []);
  await context.close();
});
