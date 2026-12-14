// Build brandizzata SitoANorma: logo, nome, credito nelle preferenze, reopen in basso a destra o a sinistra, accessibilità e registro dei consensi.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, settle, axe } from './helpers.mjs';
import { RECORDS } from '../../demo/server.mjs';

let env;
before(async () => (env = await setup()));
after(async () => env?.close());

const banner = '[data-legal="cookie-banner"]';
const prefs = '[data-legal="cookie-preferences"]';
const fmt = (v) => JSON.stringify(v, null, 2);

for (const scheme of ['light', 'dark']) {
  test(`sitoanorma (${scheme}): axe-core senza violazioni su banner, preferenze e reopen`, async () => {
    const { page, context, errors } = await newPage(env, '/demo/sitoanorma.html', { colorScheme: scheme });
    await settle(page);
    let v = await axe(page, banner);
    assert.deepEqual(v, [], fmt(v));
    await page.click(`${banner} [data-legal-action="settings"]`);
    await page.$$eval(`${prefs} details`, (ds) => ds.forEach((d) => (d.open = true)));
    v = await axe(page, prefs);
    assert.deepEqual(v, [], fmt(v));
    await page.click(`${prefs} [data-legal-action="reject"]`);
    await settle(page, 100);
    v = await axe(page, '.lc-reopen');
    assert.deepEqual(v, [], fmt(v));
    assert.deepEqual(errors, []);
    await context.close();
  });
}

test('sitoanorma: logo, nome, credito solo nelle preferenze e reopen in basso a destra, solo logo', async () => {
  const { page, context } = await newPage(env, '/demo/sitoanorma.html');
  await settle(page);
  assert.equal(await page.getAttribute(banner, 'data-lc-brand'), 'sitoanorma');
  assert.equal(await page.locator(`${banner} .lc-logo`).count(), 1);
  assert.equal(await page.locator(`${prefs} .lc-logo`).count(), 1);
  assert.equal(await page.getAttribute('.lc-reopen', 'data-lc-pos'), 'bottom-right');
  assert.equal(await page.locator('.lc-reopen .lc-logo').count(), 1);
  assert.equal(await page.locator(`${banner} .lc-credit`).count(), 0, 'niente credito nel primo livello');
  assert.equal(await page.locator(`${prefs} .lc-credit a[rel="nofollow noopener"]`).count(), 1, 'credito nelle preferenze');
  assert.ok(await page.locator('.lc-reopen').evaluate((e) => e.classList.contains('lc-reopen-icon')), 'reopen solo logo di predefinito');
  assert.equal(await page.locator('.lc-reopen .lc-sr').count(), 1, 'scritta per i lettori di schermo');
  assert.ok(await page.getAttribute('.lc-reopen', 'title'));
  // look predefinito 'sitoanorma': IBM Plex Sans in testa allo stack (usato solo se il sito lo carica)
  assert.match(await page.$eval(banner, (e) => getComputedStyle(e).fontFamily), /^"IBM Plex Sans"/);
  assert.equal(await page.getAttribute(banner, 'data-lc-look'), null);
  await context.close();
});

test("sitoanorma: reopenButton 'bottom-left' con il logo, a sinistra", async () => {
  const { page, context } = await newPage(env, null);
  await page.route('**/demo/sitoanorma.html', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace("record:", "reopenButton: 'bottom-left', record:");
    await route.fulfill({ response: res, body });
  });
  await page.goto(env.base + '/demo/sitoanorma.html');
  await settle(page);
  await page.click(`${banner} [data-legal-action="reject"]`);
  await settle(page, 100);
  assert.equal(await page.getAttribute('.lc-reopen', 'data-lc-pos'), 'bottom-left');
  assert.equal(await page.locator('.lc-reopen .lc-logo').count(), 1);
  const box = await page.locator('.lc-reopen').boundingBox();
  const width = await page.evaluate(() => window.innerWidth);
  assert.ok(box.x < width / 2, `pulsante a sinistra (x=${box.x}, larghezza=${width})`);
  await context.close();
});

test('sitoanorma: brand none non toglie il logo; credit: false toglie il credito', async () => {
  const { page, context } = await newPage(env, null);
  await page.route('**/demo/sitoanorma.html', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace("record:", "credit: false, brand: 'none', record:");
    await route.fulfill({ response: res, body });
  });
  await page.goto(env.base + '/demo/sitoanorma.html');
  await settle(page);
  assert.equal(await page.locator('.lc-credit').count(), 0);
  assert.equal(await page.locator('.lc-logo').count(), 3, 'banner, preferenze e pulsante');
  assert.equal(await page.getAttribute(banner, 'data-lc-brand'), 'sitoanorma');
  await context.close();
});

test('record URL: POST JSON con id, timestamp, policy, scelte e user agent', async () => {
  RECORDS.length = 0;
  const { page, context } = await newPage(env, '/demo/sitoanorma.html');
  await settle(page);
  await page.click(`${banner} [data-legal-action="reject"]`);
  await page.waitForFunction(async () => (await (await fetch('/demo/consent-log')).json()).length > 0);
  const state = await page.evaluate(() => window.legalConsent.get());
  assert.equal(RECORDS.length, 1);
  const r = RECORDS[0];
  assert.equal(r.id, state.id);
  assert.equal(r.at, state.at);
  assert.equal(r.policy, '2026-11-01');
  assert.deepEqual(r.categories, state.categories);
  assert.equal(r.categories.analytics, false);
  assert.match(r.userAgent, /Chrome/);
  assert.match(r.url, /\/demo\/sitoanorma\.html$/);
  await context.close();
});

test('record funzione: riceve il record; se lancia, la scelta resta valida', async () => {
  const { page, context } = await newPage(env, null);
  await page.route('**/demo/sitoanorma.html', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace('record:', "record: function (r) { (window.__recs = window.__recs || []).push(r); throw new Error('giù'); }, _x:");
    await route.fulfill({ response: res, body });
  });
  await page.goto(env.base + '/demo/sitoanorma.html');
  await settle(page);
  await page.click(`${banner} [data-legal-action="accept"]`);
  await settle(page, 100);
  const [recs, state, hidden] = await page.evaluate(() => [window.__recs, window.legalConsent.get(), document.querySelector('[data-legal="cookie-banner"]').hidden]);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].id, state.id);
  assert.equal(recs[0].categories.marketing, true);
  assert.equal(hidden, true);
  await context.close();
});
