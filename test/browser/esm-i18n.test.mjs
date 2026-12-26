// Build ESM, testi inglesi, tema scuro forzato, opzioni (credito nelle preferenze, categorie scelte, reopen a destra).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, settle, axe } from './helpers.mjs';

let env;
before(async () => (env = await setup()));
after(async () => env?.close());

test('ESM + inglese + tema scuro + opzioni', async () => {
  const { page, context, hosts, external, errors } = await newPage(env, '/demo/esm-en.html');
  await settle(page);
  assert.deepEqual(external, []);
  const b = '[data-legal="cookie-banner"]';
  assert.equal(await page.textContent(`${b} [data-legal-action="accept"]`), 'Accept all');
  assert.equal(await page.textContent(`${b} [data-legal-action="reject"]`), 'Reject all');
  assert.equal(await page.getAttribute(b, 'data-lc-theme'), 'dark');
  const dl = await page.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)));
  assert.equal(dl[0][2].wait_for_update, 1000);
  assert.deepEqual(dl.find((a) => a[1] === 'url_passthrough'), ['set', 'url_passthrough', true]);
  await page.click(`${b} [data-legal-action="settings"]`);
  const cats = await page.$$eval('[data-legal="cookie-preferences"] input[data-legal-category]', (bs) => bs.map((x) => x.getAttribute('data-legal-category')));
  assert.deepEqual(cats, ['necessary', 'analytics']);
  assert.equal(await page.locator('[data-legal="cookie-preferences"] .lc-credit a').count(), 1, 'credito nelle preferenze');
  const v = await axe(page, '[data-legal="cookie-preferences"]');
  assert.deepEqual(v, [], JSON.stringify(v, null, 2));
  await page.click('[data-legal="cookie-preferences"] [data-legal-action="accept"]');
  await settle(page);
  assert.ok(hosts().includes('www.googletagmanager.com'));
  assert.equal(await page.getAttribute('.lc-reopen', 'data-lc-pos'), 'bottom-right');
  assert.equal((await page.textContent('.lc-reopen .lc-sr')).trim(), 'Cookie preferences', 'scritta solo per i lettori di schermo');
  assert.equal(await page.getAttribute('.lc-reopen', 'title'), 'Cookie preferences');
  assert.deepEqual(errors, []);
  await context.close();
});

test('credito: assente nel banner, presente nelle preferenze, senza richieste', async () => {
  const { page, context, external } = await newPage(env);
  assert.equal(await page.locator('[data-legal="cookie-banner"] .lc-credit').count(), 0);
  await page.click('[data-legal="cookie-banner"] [data-legal-action="settings"]');
  assert.equal(await page.textContent('[data-legal="cookie-preferences"] .lc-credit'), 'SitoANorma.it');
  assert.doesNotMatch(await page.textContent('body'), /Banner (gratuito )?di SitoANorma/);
  assert.deepEqual(external, []);
  await context.close();
});
