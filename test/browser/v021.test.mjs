// 0.21/0.22: credito solo nelle preferenze, reopen solo logo, scroll bloccato senza salto di layout, banner modale, banner nascosto con le
// preferenze aperte e ricomparsa dopo la chiusura senza scelta.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { setup, pageWith, settle, axe, activeInfo } from './helpers.mjs';

// Chrome senza --hide-scrollbars (aggiunto da Playwright in headless): scrollbar classiche, per misurare il gutter.
let base;
let env;
before(async () => {
  base = await setup();
  const browser = await chromium.launch({ channel: process.env.LEGAL_CONSENT_CHANNEL || 'chrome', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] });
  env = { ...base, browser };
});
after(async () => {
  await env?.browser.close();
  await base?.close();
});

const banner = '[data-legal="cookie-banner"]';
const prefs = '[data-legal="cookie-preferences"]';
const fmt = (v) => JSON.stringify(v, null, 2);
const CATS = { categories: ['analytics', 'marketing'] };
// Scelta salvata con tutto rifiutato: reset() mostra di nuovo il banner senza ricaricare (nessuna revoca).
const SAVED = `<script>localStorage.setItem('legal-consent', JSON.stringify({ v: '0.1', id: 'x', at: new Date().toISOString(), policy: '2026-11-01', categories: { necessary: true, preferences: false, analytics: false, marketing: false } }));</script>`;
const LONG = '<div id="probe" style="margin:40px auto;width:60%;height:40px;background:#ccc">sonda</div><div style="height:4000px"></div>';

const probe = (page) => page.evaluate(() => {
  const r = document.getElementById('probe').getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, sy: window.scrollY };
});
const htmlState = (page) => page.evaluate(() => {
  const s = document.documentElement.style;
  return { overflow: s.overflow, gutter: s.getPropertyValue('scrollbar-gutter'), pad: s.paddingRight, bar: window.innerWidth - document.documentElement.clientWidth };
});

test('credito solo nelle preferenze (link nofollow) e reopen solo logo con la scritta per i lettori di schermo', async () => {
  const { page, context } = await pageWith(env, { config: CATS });
  assert.equal(await page.locator(`${banner} .lc-credit`).count(), 0, 'niente credito nel primo livello');
  await page.click(`${banner} [data-legal-action="settings"]`);
  const a = await page.$eval(`${prefs} .lc-credit a`, (e) => ({ text: e.textContent, href: e.getAttribute('href'), rel: e.rel, target: e.target }));
  assert.deepEqual(a, { text: 'SitoAnorma.it', href: 'https://sitoanorma.it/?utm_source=banner&utm_medium=referral', rel: 'nofollow noopener', target: '_blank' });
  assert.doesNotMatch(await page.textContent('body'), /Banner (gratuito )?di SitoANorma/);
  await page.click(`${prefs} [data-legal-action="reject"]`);
  await settle(page, 100);
  const r = await page.$eval('.lc-reopen', (e) => ({ icon: e.classList.contains('lc-reopen-icon'), sr: e.querySelector('.lc-sr')?.textContent, title: e.title, logo: !!e.querySelector('.lc-logo') }));
  assert.deepEqual(r, { icon: true, sr: 'Preferenze cookie', title: 'Preferenze cookie', logo: true });
  await context.close();
});

test('reopenButton { label: true } riattiva la scritta; brand none (build interna) usa l\'icona neutra senza scritta', async () => {
  let { page, context } = await pageWith(env, { config: { ...CATS, reopenButton: { label: true } }, before: SAVED });
  assert.equal(await page.$eval('.lc-reopen', (e) => e.classList.contains('lc-reopen-icon')), false);
  assert.ok(await page.isVisible('.lc-reopen >> text=Preferenze cookie'));
  await context.close();
  ({ page, context } = await pageWith(env, { build: 'platform', config: CATS, before: SAVED }));
  const r = await page.$eval('.lc-reopen', (e) => ({ icon: e.classList.contains('lc-reopen-icon'), svg: !!e.querySelector('svg:not(.lc-logo)'), sr: !!e.querySelector('.lc-sr') }));
  assert.deepEqual(r, { icon: true, svg: true, sr: true });
  await context.close();
});

test('scroll bloccato con scrollbar-gutter: nessun salto di layout, posizione di scroll invariata e ripristinata', async () => {
  const { page, context } = await pageWith(env, { config: CATS, before: SAVED, body: LONG });
  await page.evaluate(() => window.scrollTo(0, 600));
  const start = await probe(page);
  const before0 = await htmlState(page);
  assert.ok(before0.bar > 0, `il browser di prova ha una scrollbar classica (${before0.bar}px)`);
  await page.evaluate(() => window.legalConsent.reset());
  assert.ok(await page.isVisible(banner));
  const locked = await htmlState(page);
  assert.equal(locked.overflow, 'hidden');
  assert.equal(locked.gutter, 'stable');
  assert.deepEqual(await probe(page), start, 'la sonda resta allo stesso pixel');
  await page.mouse.wheel(0, 800);
  await page.keyboard.press('End');
  await settle(page, 150);
  assert.equal((await probe(page)).sy, 600, 'la pagina non scorre');
  assert.equal(await page.getAttribute(banner, 'aria-modal'), 'true');
  await page.click(`${banner} [data-legal-action="accept"]`);
  assert.deepEqual(await htmlState(page), before0, 'stili originali ripristinati');
  assert.deepEqual(await probe(page), start);
  await context.close();
});

test('fallback senza scrollbar-gutter: padding-right pari alla scrollbar, poi ripristinato', async () => {
  const head = '<script>const s = CSS.supports.bind(CSS); CSS.supports = (a, b) => (/scrollbar-gutter/.test(a) ? false : s(a, b));</script>';
  const { page, context } = await pageWith(env, { config: CATS, before: SAVED + head, body: LONG });
  await page.evaluate(() => window.scrollTo(0, 300));
  const start = await probe(page);
  const before0 = await htmlState(page);
  await page.evaluate(() => window.legalConsent.reset());
  const locked = await htmlState(page);
  assert.equal(locked.gutter, '');
  assert.equal(locked.pad, `${before0.bar}px`);
  assert.deepEqual(await probe(page), start, 'la sonda resta allo stesso pixel');
  await page.click(`${banner} [data-legal-action="reject"]`);
  assert.deepEqual(await htmlState(page), before0);
  assert.deepEqual(await probe(page), start);
  await context.close();
});

test('pagina senza scrollbar: nessun gutter né padding aggiunti', async () => {
  const { page, context } = await pageWith(env, { config: CATS });
  const s = await htmlState(page);
  assert.equal(s.bar, 0);
  assert.deepEqual({ overflow: s.overflow, gutter: s.gutter, pad: s.pad }, { overflow: 'hidden', gutter: '', pad: '' });
  await context.close();
});

test('iOS: body fisso con top negativo, poi stessa posizione di scroll', async () => {
  const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  const { page, context } = await pageWith(env, { config: CATS, before: SAVED, body: LONG, options: { userAgent: ua, viewport: { width: 390, height: 844 } } });
  await page.evaluate(() => window.scrollTo(0, 700));
  const start = await probe(page);
  await page.evaluate(() => window.legalConsent.reset());
  const b = await page.evaluate(() => ({ pos: document.body.style.position, top: document.body.style.top, over: document.documentElement.style.getPropertyValue('overscroll-behavior') }));
  assert.equal(b.pos, 'fixed');
  assert.equal(b.over, 'none');
  assert.ok(parseFloat(b.top) <= -700 + 1 && parseFloat(b.top) > -760, `top negativo (${b.top})`);
  assert.equal((await probe(page)).y, start.y, 'nessun salto in alto');
  await page.click(`${banner} [data-legal-action="accept"]`);
  assert.equal(await page.evaluate(() => document.body.style.position), '');
  assert.deepEqual(await probe(page), start);
  await context.close();
});

test('lockScroll false: pagina libera, banner non modale', async () => {
  const { page, context } = await pageWith(env, { config: { ...CATS, lockScroll: false }, body: LONG });
  assert.equal((await htmlState(page)).overflow, '');
  assert.equal(await page.getAttribute(banner, 'aria-modal'), 'false');
  await page.click(`${banner} [data-legal-action="settings"]`);
  assert.equal(await page.isVisible(banner), false, 'il banner si nasconde comunque con le preferenze aperte');
  await context.close();
});

test('focus trap: Tab e Shift+Tab non escono dal banner, Esc non accetta', async () => {
  const { page, context } = await pageWith(env, { config: CATS, body: '<p><a href="#x">link della pagina</a></p>' });
  await settle(page);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const a = await activeInfo(page);
    assert.ok(a?.inBanner, `Tab: focus fuori dal banner ${fmt(a)}`);
  }
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Shift+Tab');
    const a = await activeInfo(page);
    assert.ok(a?.inBanner, `Shift+Tab: focus fuori dal banner ${fmt(a)}`);
  }
  await page.keyboard.press('Escape');
  assert.ok(await page.isVisible(banner), 'Esc non chiude il banner');
  assert.equal(await page.evaluate(() => window.legalConsent.get()), null, 'Esc non vale come scelta');
  await context.close();
});

test('preferenze dal banner: banner nascosto, scroll bloccato; X lo fa ricomparire con il focus; la scelta libera lo scroll', async () => {
  const { page, context } = await pageWith(env, { config: CATS, body: LONG });
  await settle(page);
  await page.click(`${banner} [data-legal-action="settings"]`);
  assert.ok(await page.isVisible(prefs));
  assert.equal(await page.isVisible(banner), false, 'banner nascosto dietro le preferenze');
  assert.equal((await htmlState(page)).overflow, 'hidden');
  let v = await axe(page, prefs);
  assert.deepEqual(v, [], fmt(v));
  await page.click(`${prefs} [data-lc-dismiss]`);
  assert.equal(await page.isVisible(prefs), false);
  assert.ok(await page.isVisible(banner), 'il banner ricompare');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-legal')), 'cookie-banner');
  assert.equal((await htmlState(page)).overflow, 'hidden', 'scroll ancora bloccato');
  assert.equal(await page.evaluate(() => window.legalConsent.get()), null);
  v = await axe(page, banner);
  assert.deepEqual(v, [], fmt(v));
  await page.click(`${banner} [data-legal-action="settings"]`);
  await page.click(`${prefs} [data-legal-action="save"]`);
  await settle(page, 100);
  assert.equal(await page.isVisible(banner), false);
  assert.equal(await page.isVisible(prefs), false);
  assert.equal((await htmlState(page)).overflow, '', 'scroll libero dopo la scelta');
  // dopo una scelta, il pulsante reopen apre le preferenze come prima (nessun banner che ricompare)
  await page.click('.lc-reopen');
  assert.ok(await page.isVisible(prefs));
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible(banner), false);
  assert.equal((await activeInfo(page)).action, 'reopen');
  await context.close();
});
