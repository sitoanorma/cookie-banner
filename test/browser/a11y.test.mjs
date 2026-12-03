// Accessibilità (WCAG 2.2 AA) e requisiti di forma: axe-core, tastiera, focus, pari evidenza, 320 px, zoom 200%, movimento ridotto.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, settle, axe, activeInfo } from './helpers.mjs';

let env;
before(async () => (env = await setup()));
after(async () => env?.close());

const banner = '[data-legal="cookie-banner"]';
const prefs = '[data-legal="cookie-preferences"]';
const fmt = (v) => JSON.stringify(v, null, 2);

for (const scheme of ['light', 'dark']) {
  test(`axe-core (${scheme}): banner, segnaposto, preferenze con i dettagli aperti, pulsante reopen — zero violazioni`, async () => {
    const { page, context } = await newPage(env, '/demo/', { colorScheme: scheme });
    await settle(page);
    let v = await axe(page, banner);
    assert.deepEqual(v, [], fmt(v));
    v = await axe(page, '.lc-ph');
    assert.deepEqual(v, [], fmt(v));
    await page.click(`${banner} [data-legal-action="settings"]`);
    await page.$$eval(`${prefs} details`, (ds) => ds.forEach((d) => (d.open = true)));
    v = await axe(page, prefs);
    assert.deepEqual(v, [], fmt(v));
    await page.click(`${prefs} [data-legal-action="reject"]`);
    await settle(page, 100);
    v = await axe(page, '.lc-reopen');
    assert.deepEqual(v, [], fmt(v));
    await context.close();
  });
}

test('axe-core: pagina intera della demo con il banner aperto', async () => {
  const { page, context } = await newPage(env);
  await settle(page);
  const v = await axe(page);
  assert.deepEqual(v, [], fmt(v));
  await context.close();
});

test('solo tastiera: Personalizza → preferenze (focus dentro, Tab resta nel dialog, Esc chiude e torna) → scelta → reopen', async () => {
  const { page, context, hosts } = await newPage(env);
  await settle(page);
  // il banner riceve il focus quando compare ed è il primo elemento della pagina
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-legal')), 'cookie-banner');
  const order = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const a = await activeInfo(page);
    order.push(a.action || a.text);
  }
  assert.deepEqual(order, ['cookie policy', 'Informativa privacy', 'reject', 'accept', 'settings', 'close'], 'ordine logico');
  await page.keyboard.press('Shift+Tab'); // torna su Personalizza
  assert.equal((await activeInfo(page)).action, 'settings');
  await page.keyboard.press('Enter');
  assert.ok(await page.isVisible(prefs));
  let a = await activeInfo(page);
  assert.ok(a.inPrefs, 'focus nelle preferenze');
  assert.equal(a.tag, 'H2');
  // Tab non esce dal dialog modale
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    a = await activeInfo(page);
    assert.ok(a && (a.inPrefs || a.tag === 'BODY'), `focus fuori dalle preferenze: ${fmt(a)}`);
  }
  assert.ok(!(await page.isVisible(banner)), 'con le preferenze aperte il banner è nascosto');
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible(prefs)), 'Esc chiude');
  assert.ok(await page.isVisible(banner), 'senza scelta il banner ricompare');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-legal')), 'cookie-banner', 'focus sul banner');
  // Spazio sulla casella, Invio su Salva
  await page.focus(`${banner} [data-legal-action="settings"]`);
  await page.keyboard.press('Enter');
  await page.focus(`${prefs} input[data-legal-category="marketing"]`);
  await page.keyboard.press('Space');
  assert.equal(await page.isChecked(`${prefs} input[data-legal-category="marketing"]`), true);
  await page.focus(`${prefs} [data-legal-action="save"]`);
  await page.keyboard.press('Enter');
  await settle(page);
  assert.ok(!(await page.isVisible(banner)));
  assert.ok(hosts().includes('connect.facebook.net'));
  // dopo la scelta il Tab riparte dall'inizio della pagina (il banner era il primo elemento)
  await page.keyboard.press('Tab');
  a = await activeInfo(page);
  assert.ok(a.tag !== 'BODY' && !a.inBanner, `focus nella pagina: ${fmt(a)}`);
  // reopen da tastiera, poi Esc riporta il focus sul pulsante
  await page.focus('.lc-reopen');
  await page.keyboard.press('Enter');
  assert.ok(await page.isVisible(prefs));
  assert.equal(await page.isChecked(`${prefs} input[data-legal-category="marketing"]`), true);
  await page.keyboard.press('Escape');
  assert.equal((await activeInfo(page)).action, 'reopen');
  await context.close();
});

test('focus visibile su tutti i comandi del banner e delle preferenze', async () => {
  const { page, context } = await newPage(env);
  await settle(page);
  const check = async (sel) => {
    const els = await page.$$(sel);
    for (const el of els) {
      await page.keyboard.press('Shift'); // modalità tastiera per :focus-visible
      await el.focus();
      const o = await el.evaluate((e) => {
        const s = getComputedStyle(e);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), visible: e.matches(':focus-visible') };
      });
      assert.ok(o.visible && o.style !== 'none' && o.width >= 2, `${sel}: ${fmt(o)}`);
    }
  };
  await check(`${banner} button, ${banner} a`);
  await page.click(`${banner} [data-legal-action="settings"]`);
  await check(`${prefs} button, ${prefs} a:visible, ${prefs} input:not([disabled]), ${prefs} summary`);
  await context.close();
});

test('pari evidenza: «Rifiuta» e «Accetta» con stessa forma, dimensione, colori e livello', async () => {
  const { page, context } = await newPage(env);
  await settle(page);
  for (const root of [banner, prefs]) {
    if (root === prefs) await page.click(`${banner} [data-legal-action="settings"]`);
    const [r, a] = await Promise.all(
      ['reject', 'accept'].map((act) =>
        page.$eval(`${root} [data-legal-action="${act}"]`, (e) => {
          const s = getComputedStyle(e);
          const b = e.getBoundingClientRect();
          return { w: Math.round(b.width), h: Math.round(b.height), top: Math.round(b.top), bg: s.backgroundColor, fg: s.color, fs: s.fontSize, fw: s.fontWeight, border: s.border, radius: s.borderRadius, cls: e.className };
        }),
      ),
    );
    assert.deepEqual({ ...r, w: 0 }, { ...a, w: 0 }, `${root}: ${fmt([r, a])}`);
    assert.ok(Math.abs(r.w - a.w) <= 2, `larghezza ${r.w} vs ${a.w}`);
  }
  await context.close();
});

test('320 px e zoom 200% (640 px CSS): niente scorrimento orizzontale, tutti i comandi raggiungibili', async () => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 640, height: 400 }]) {
    const { page, context } = await newPage(env, '/demo/', { viewport });
    await settle(page);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok((await overflow()) <= 0, `pagina più larga dello schermo a ${viewport.width}px`);
    for (const act of ['reject', 'accept', 'settings', 'close']) {
      const b = page.locator(`${banner} [data-legal-action="${act}"]`);
      await b.scrollIntoViewIfNeeded();
      const box = await b.boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width, `${act} dentro lo schermo`);
      assert.ok(box.height >= 24 && box.width >= 24, `${act}: area di almeno 24×24 px (2.5.8)`);
    }
    const inner = await page.$eval(banner, (e) => e.scrollWidth - e.clientWidth);
    assert.ok(inner <= 0, 'banner senza scorrimento orizzontale');
    await page.click(`${banner} [data-legal-action="settings"]`);
    const p = await page.$eval(prefs, (e) => {
      const b = e.getBoundingClientRect();
      return { left: b.left, right: b.right, sw: e.scrollWidth - e.clientWidth };
    });
    assert.ok(p.left >= 0 && p.right <= viewport.width && p.sw <= 0, `preferenze dentro lo schermo: ${fmt(p)}`);
    const save = page.locator(`${prefs} [data-legal-action="save"]`);
    await save.scrollIntoViewIfNeeded();
    assert.ok(await save.isVisible());
    await save.click();
    assert.ok(!(await page.isVisible(prefs)));
    await context.close();
  }
});

test('WCAG 2.4.11: con il banner aperto, la pagina lascia spazio in fondo (scroll-padding) e lo toglie dopo la scelta', async () => {
  const { page, context } = await newPage(env);
  await settle(page);
  const h = await page.$eval(banner, (e) => e.getBoundingClientRect().height);
  const pad = await page.evaluate(() => parseFloat(document.documentElement.style.scrollPaddingBottom));
  assert.ok(pad >= h, `scroll-padding ${pad} >= altezza banner ${h}`);
  await page.click(`${banner} [data-legal-action="reject"]`);
  assert.equal(await page.evaluate(() => document.documentElement.style.scrollPaddingBottom), '');
  await context.close();
});

test('prefers-reduced-motion: nessuna animazione né transizione', async () => {
  const { page, context } = await newPage(env, '/demo/', { reducedMotion: 'reduce' });
  await settle(page);
  const m = await page.$eval(banner, (e) => {
    const b = e.querySelector('.lc-btn');
    return { anim: getComputedStyle(e).animationName, trans: getComputedStyle(b).transitionDuration };
  });
  assert.deepEqual(m, { anim: 'none', trans: '0s' });
  await context.close();
});

test('lettori di schermo: dialog con nome e descrizione, X con etichetta, annuncio dopo la scelta', async () => {
  const { page, context } = await newPage(env);
  await settle(page);
  const info = await page.$eval(banner, (e) => ({
    role: e.getAttribute('role'),
    name: document.getElementById(e.getAttribute('aria-labelledby'))?.textContent,
    desc: document.getElementById(e.getAttribute('aria-describedby'))?.textContent,
    x: e.querySelector('[data-legal-action="close"]').getAttribute('aria-label'),
  }));
  assert.equal(info.role, 'dialog');
  assert.ok(info.name.length > 5);
  assert.match(info.desc, /cookie policy/);
  assert.equal(info.x, 'Chiudi e rifiuta tutto');
  await page.click(`${banner} [data-legal-action="reject"]`);
  await page.waitForTimeout(150);
  assert.equal(await page.textContent('[role="status"].lc'), 'Scelte sui cookie salvate.');
  await context.close();
});
