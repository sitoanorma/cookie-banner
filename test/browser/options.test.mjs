// 0.19: brand separato dal tema, intestazione a due righe, pulsante solo icona e nascondibile, animazioni, tema 'class',
// CSS in testa all'<head>, legal:ready ed emitOnLoad, categorie trovate, Consent Mode senza doppio default, credito,
// tipi di memoria e conteggio dei servizi.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, pageWith, settle, axe } from './helpers.mjs';

let env;
before(async () => (env = await setup()));
after(async () => env?.close());

const banner = '[data-legal="cookie-banner"]';
const prefs = '[data-legal="cookie-preferences"]';
const fmt = (v) => JSON.stringify(v, null, 2);
const CATS = { categories: ['analytics', 'marketing'] };
const SAVED = (policy = '2026-11-01') =>
  `<script>localStorage.setItem('legal-consent', JSON.stringify({ v: '0.1', id: 'x', at: new Date().toISOString(), policy: '${policy}', categories: { necessary: true, preferences: false, analytics: true, marketing: false } }));</script>`;

// --- 1. brand separato dal tema --------------------------------------------------------------------------------------------

test('brand: cambia solo logo, nome e credito; colori, font e bordi sono gli stessi di brand none', async () => {
  const look = async (brand) => {
    const { page, context } = await pageWith(env, { build: 'platform', config: { ...CATS, brand } });
    const s = await page.$eval(banner, (e) => {
      const c = getComputedStyle(e);
      const b = getComputedStyle(e.querySelector('[data-legal-action="accept"]'));
      return { bg: c.backgroundColor, font: c.fontFamily, borderTop: c.borderTop, padding: c.padding, btn: b.backgroundColor, btnAlt: getComputedStyle(e.querySelector('[data-legal-action="settings"]')).borderColor };
    });
    await context.close();
    return s;
  };
  assert.deepEqual(await look('sitoanorma'), await look('none'));
});

const computed = (page) =>
  page.$eval(banner, (e) => {
    const c = getComputedStyle(e);
    const b = getComputedStyle(e.querySelector('[data-legal-action="accept"]'));
    return { fg: c.color, font: c.fontFamily, borderTop: c.borderTopWidth, btn: b.backgroundColor, look: e.getAttribute('data-lc-look') };
  });

test("look: predefinito 'sitoanorma' (blu #1a56db, testo #0b1f4d, IBM Plex Sans), 'neutral' con data-lc-look", async () => {
  let r = await pageWith(env, { config: CATS });
  assert.deepEqual(await computed(r.page), { fg: 'rgb(11, 31, 77)', font: (await computed(r.page)).font, borderTop: '4px', btn: 'rgb(26, 86, 219)', look: null });
  assert.match((await computed(r.page)).font, /^"IBM Plex Sans"/);
  await r.context.close();
  r = await pageWith(env, { config: { ...CATS, look: 'neutral' } });
  const n = await computed(r.page);
  assert.equal(n.look, 'neutral');
  assert.equal(n.btn, 'rgb(29, 78, 216)');
  assert.equal(n.borderTop, '1px');
  assert.doesNotMatch(n.font, /IBM Plex/);
  await r.context.close();
});

test('look, theme e brand indipendenti: il brand non cambia il look, il tema scuro vale per entrambi i look', async () => {
  const get = async (config, build) => {
    const { page, context } = await pageWith(env, { config: { ...CATS, ...config }, build });
    const s = await computed(page);
    await context.close();
    return s;
  };
  assert.deepEqual(await get({ look: 'neutral', brand: 'sitoanorma' }, 'platform'), await get({ look: 'neutral', brand: 'none' }, 'platform'));
  assert.deepEqual(await get({ look: 'sitoanorma', brand: 'none' }, 'platform'), await get({ look: 'sitoanorma', brand: 'sitoanorma' }, 'platform'));
  assert.equal((await get({ theme: 'dark' })).btn, 'rgb(143, 176, 247)');
  assert.equal((await get({ theme: 'dark', look: 'neutral' })).btn, 'rgb(155, 188, 255)');
  // build neutra: look 'neutral'
  const neutral = await get({}, 'neutral');
  assert.equal(neutral.look, 'neutral');
  assert.equal(neutral.btn, 'rgb(29, 78, 216)');
});

test('le variabili --lc-* del sito vincono su entrambi i look', async () => {
  const site = '<style>.lc { --lc-accent: rgb(10, 120, 60); --lc-fg: rgb(4, 5, 6); }</style>';
  for (const look of ['sitoanorma', 'neutral']) {
    const { page, context } = await pageWith(env, { config: { ...CATS, look }, head: site });
    const s = await computed(page);
    assert.equal(s.btn, 'rgb(10, 120, 60)', look);
    assert.equal(s.fg, 'rgb(4, 5, 6)', look);
    await context.close();
  }
});

test('una regola .lc { } del sito vince senza .lc.lc; lo <style> del banner è il primo dell\'<head>', async () => {
  const site = '<style>.lc { --lc-accent: rgb(10, 120, 60); background-color: rgb(1, 2, 3); padding: 7px; } .lc-reopen { border-radius: 3px; }</style>';
  const { page, context } = await pageWith(env, { config: { ...CATS, reopenButton: { label: false } }, head: site });
  const s = await page.$eval(banner, (e) => ({ bg: getComputedStyle(e).backgroundColor, pad: getComputedStyle(e).paddingTop, btn: getComputedStyle(e.querySelector('[data-legal-action="accept"]')).backgroundColor }));
  assert.deepEqual(s, { bg: 'rgb(1, 2, 3)', pad: '7px', btn: 'rgb(10, 120, 60)' });
  assert.equal(await page.evaluate(() => document.head.firstElementChild?.hasAttribute('data-lc-style')), true);
  await page.click(`${banner} [data-legal-action="reject"]`);
  assert.equal(await page.$eval('.lc-reopen', (e) => getComputedStyle(e).borderRadius), '3px');
  await context.close();
});

// --- 2. intestazione ---------------------------------------------------------------------------------------------------------

test('intestazione SitoANorma: logo + «SitoANorma» + titolo; il nome del dialog è solo il titolo', async () => {
  const { page, context } = await pageWith(env, { config: CATS });
  for (const root of [banner, prefs]) {
    const h = await page.$eval(root, (e) => {
      const head = e.querySelector('.lc-head');
      const title = document.getElementById(e.getAttribute('aria-labelledby'));
      const logo = head.querySelector(':scope > svg.lc-logo');
      const text = head.querySelector(':scope > .lc-head-text');
      return {
        order: Array.from(text.children).map((c) => c.className),
        brand: text.querySelector('.lc-brand-name')?.textContent,
        titleTag: title.tagName,
        titleInText: title.parentElement === text,
        name: title.textContent,
        brandInHeading: !!title.querySelector('.lc-brand-name'),
        logoH: Math.round(logo.getBoundingClientRect().height),
        textH: Math.round(text.getBoundingClientRect().height),
        logoFill: logo.querySelector('rect').getAttribute('fill'),
      };
    });
    assert.deepEqual(h.order, ['lc-brand-name', 'lc-title'], root);
    assert.equal(h.brand, 'SitoANorma');
    assert.equal(h.titleTag, 'H2');
    assert.ok(h.titleInText && !h.brandInHeading);
    assert.ok(!h.name.includes('SitoANorma'), `nome del dialog: ${h.name}`);
    assert.ok(Math.abs(h.logoH - h.textH) <= 3, `logo alto quanto le due righe: ${h.logoH} vs ${h.textH}`);
    assert.equal(h.logoFill, '#1a56db');
    if (root === banner) await page.click(`${banner} [data-legal-action="settings"]`);
  }
  await context.close();
});

test('intestazione: brandName false = solo logo; brand none (build interna) = solo titolo', async () => {
  let { page, context } = await pageWith(env, { config: { ...CATS, brandName: false } });
  assert.equal(await page.locator(`${banner} .lc-logo`).count(), 1);
  assert.equal(await page.locator('.lc-brand-name').count(), 0);
  await context.close();
  ({ page, context } = await pageWith(env, { build: 'platform', config: { ...CATS, brand: 'none' } }));
  assert.equal(await page.locator('.lc-logo, .lc-brand-name').count(), 0);
  assert.deepEqual(await page.$eval(`${banner} .lc-head-text`, (e) => Array.from(e.children).map((c) => c.tagName)), ['H2']);
  await context.close();
});

test("marchio fisso nelle build pubbliche: brand 'none' ignorato, logo in banner, preferenze e pulsante, stile del sito libero", async () => {
  for (const build of ['min', 'neutral', 'esm']) {
    for (const brand of [undefined, 'none']) {
      const r = await pageWith(env, { build, config: { ...CATS, look: 'neutral', brand }, head: '<style>.lc { --lc-accent: #0a7a3d; }</style>' });
      const where = `${build} ${brand}`;
      for (const root of [banner, '[data-legal="cookie-preferences"]', '.lc-reopen']) assert.equal(await r.page.locator(`${root} .lc-logo`).count(), 1, `${where} ${root}`);
      assert.equal(await r.page.$eval(`${banner} [data-legal-action="accept"]`, (e) => getComputedStyle(e).backgroundColor), 'rgb(10, 122, 61)', where);
      await r.page.click(`${banner} [data-legal-action="reject"]`);
      await r.page.waitForSelector('.lc-reopen .lc-logo', { state: 'visible' });
      await r.context.close();
    }
  }
});

// --- 3. pulsante di riapertura -------------------------------------------------------------------------------------------

test('reopen solo icona: logo che riempie il pulsante, nome per i lettori di schermo e title, focus visibile, axe', async () => {
  for (const scheme of ['light', 'dark']) {
    const { page, context } = await pageWith(env, { config: { ...CATS, reopenButton: { position: 'bottom-left', label: false } }, before: SAVED(), options: { colorScheme: scheme } });
    const r = await page.$eval('.lc-reopen', (e) => {
      const b = e.getBoundingClientRect();
      const l = e.querySelector('.lc-logo').getBoundingClientRect();
      const s = getComputedStyle(e);
      return { pos: e.getAttribute('data-lc-pos'), title: e.title, sr: e.querySelector('.lc-sr')?.textContent, w: b.width, lw: l.width, lh: l.height, h: b.height, left: b.left, padding: s.padding, border: s.borderTopWidth };
    });
    assert.equal(r.pos, 'bottom-left');
    assert.equal(r.title, 'Preferenze cookie');
    assert.equal(r.sr, 'Preferenze cookie');
    assert.deepEqual([r.padding, r.border], ['0px', '0px']);
    assert.ok(Math.abs(r.lw - r.w) < 1 && Math.abs(r.lh - r.h) < 1, `logo ${r.lw}×${r.lh} nel pulsante ${r.w}×${r.h}`);
    assert.ok(r.w >= 44, 'area di almeno 44 px');
    assert.ok(r.left < 100);
    await page.keyboard.press('Shift');
    await page.focus('.lc-reopen');
    const o = await page.$eval('.lc-reopen', (e) => ({ v: e.matches(':focus-visible'), w: parseFloat(getComputedStyle(e).outlineWidth), s: getComputedStyle(e).outlineStyle }));
    assert.ok(o.v && o.w >= 2 && o.s !== 'none', fmt(o));
    const v = await axe(page, '.lc-reopen');
    assert.deepEqual(v, [], fmt(v));
    await context.close();
  }
});

test("reopen: brand 'reopen' (build interna) mette il logo solo sul pulsante", async () => {
  const { page, context } = await pageWith(env, { build: 'platform', config: { ...CATS, brand: 'reopen', reopenButton: 'bottom-left' } });
  assert.equal(await page.locator(`${banner} .lc-logo, [data-legal="cookie-preferences"] .lc-logo, .lc-brand-name`).count(), 0);
  await page.click(`${banner} [data-legal-action="reject"]`);
  await page.waitForSelector('.lc-reopen .lc-logo', { state: 'visible' });
  await context.close();
});

test('reopen: brand none (build interna) con { label: false } mostra l\'icona; posizione predefinita a sinistra', async () => {
  const { page, context } = await pageWith(env, { build: 'platform', config: { ...CATS, reopenButton: { label: false } }, before: SAVED() });
  assert.equal(await page.getAttribute('.lc-reopen', 'data-lc-pos'), 'bottom-left');
  assert.equal(await page.locator('.lc-reopen svg').count(), 1);
  assert.equal(await page.locator('.lc-reopen .lc-sr').count(), 1);
  await context.close();
});

test('reopenHidden: nascosto mentre la funzione dà true (rivalutata allo scroll), più setReopenHidden', async () => {
  const { page, context } = await pageWith(env, {
    config: { ...CATS, __raw: 'reopenHidden: function () { return window.scrollY < 200; },' },
    before: SAVED(),
    body: '<div style="height:3000px"></div>',
  });
  const state = () => page.$eval('.lc-reopen', (e) => ({ attr: e.hasAttribute('data-lc-hidden'), vis: getComputedStyle(e).visibility }));
  assert.deepEqual(await state(), { attr: true, vis: 'hidden' });
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForFunction(() => !document.querySelector('.lc-reopen').hasAttribute('data-lc-hidden'));
  assert.deepEqual(await state(), { attr: false, vis: 'visible' });
  await page.evaluate(() => window.legalConsent.setReopenHidden(true));
  assert.equal((await state()).attr, true);
  await page.evaluate(() => window.legalConsent.setReopenHidden(null));
  assert.equal((await state()).attr, false);
  await context.close();
});

// --- 4. animazioni --------------------------------------------------------------------------------------------------------

test('animazioni: entrata e uscita del banner, dialog e pulsante, solo senza prefers-reduced-motion', async () => {
  const { page, context } = await pageWith(env, { config: CATS, options: { reducedMotion: 'no-preference' } });
  const vars = await page.$eval(banner, (e) => ({ anim: getComputedStyle(e).animationName, d: getComputedStyle(e).getPropertyValue('--lc-duration').trim() }));
  assert.equal(vars.anim, 'lc-in');
  assert.match(vars.d, /^(200ms|0?\.2s)$/, 'durata da --lc-duration');
  await page.click(`${banner} [data-legal-action="settings"]`);
  const t = await page.$eval(prefs, (e) => getComputedStyle(e).transitionProperty);
  assert.match(t, /opacity/);
  assert.match(t, /transform/);
  await page.waitForFunction((s) => getComputedStyle(document.querySelector(s)).opacity === '1', prefs);
  // con le preferenze aperte il banner è già nascosto, senza animazione d'uscita sovrapposta
  assert.deepEqual(await page.$eval(banner, (e) => ({ hidden: e.hidden, leaving: e.hasAttribute('data-lc-leaving') })), { hidden: true, leaving: false });
  await page.keyboard.press('Escape');
  await page.waitForFunction((s) => !document.querySelector(s).hidden, banner);
  assert.equal(await page.$eval(banner, (e) => getComputedStyle(e).animationName), 'lc-in', "il banner ricompare con l'animazione di entrata");
  await page.click(`${banner} [data-legal-action="reject"]`);
  // uscita: prima l'animazione (banner inerte), poi hidden
  const leaving = await page.$eval(banner, (e) => ({ hidden: e.hidden, leaving: e.hasAttribute('data-lc-leaving'), inert: e.inert, anim: getComputedStyle(e).animationName }));
  assert.deepEqual(leaving, { hidden: false, leaving: true, inert: true, anim: 'lc-out' });
  await page.waitForFunction((s) => document.querySelector(s).hidden, banner, { timeout: 2000 });
  assert.equal(await page.$eval('.lc-reopen', (e) => getComputedStyle(e).animationName), 'lc-pop');
  const btn = await page.$eval('.lc-reopen', (e) => getComputedStyle(e).transitionProperty);
  assert.match(btn, /transform/);
  await context.close();
});

test('movimento ridotto: uscita immediata, nessuna animazione né transizione', async () => {
  const { page, context } = await pageWith(env, { config: CATS, options: { reducedMotion: 'reduce' } });
  assert.equal(await page.$eval(banner, (e) => getComputedStyle(e).animationName), 'none');
  await page.click(`${banner} [data-legal-action="settings"]`);
  assert.equal(await page.$eval(prefs, (e) => getComputedStyle(e).transitionDuration), '0s');
  await page.click(`${prefs} [data-legal-action="reject"]`);
  assert.equal(await page.$eval(banner, (e) => e.hidden), true);
  assert.equal(await page.$eval('.lc-reopen', (e) => getComputedStyle(e).animationName), 'none');
  await context.close();
});

// --- 5. tema 'class' ------------------------------------------------------------------------------------------------------

test("theme 'class': segue html.dark senza ricaricare; darkSelector personalizzato; axe in scuro", async () => {
  let { page, context } = await pageWith(env, { config: { ...CATS, theme: 'class' }, options: { colorScheme: 'light' } });
  assert.equal(await page.getAttribute(banner, 'data-lc-theme'), 'light');
  const bgLight = await page.$eval(banner, (e) => getComputedStyle(e).backgroundColor);
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForFunction((s) => document.querySelector(s).getAttribute('data-lc-theme') === 'dark', banner);
  assert.notEqual(await page.$eval(banner, (e) => getComputedStyle(e).backgroundColor), bgLight);
  assert.equal(await page.getAttribute(prefs, 'data-lc-theme'), 'dark');
  let v = await axe(page, banner);
  assert.deepEqual(v, [], fmt(v));
  await page.click(`${banner} [data-legal-action="settings"]`);
  await page.$$eval(`${prefs} details`, (ds) => ds.forEach((d) => (d.open = true)));
  v = await axe(page, prefs);
  assert.deepEqual(v, [], fmt(v));
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.waitForFunction((s) => document.querySelector(s).getAttribute('data-lc-theme') === 'light', banner);
  await context.close();

  ({ page, context } = await pageWith(env, { config: { ...CATS, theme: 'class', darkSelector: '[data-theme="dark"]' } }));
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.waitForFunction((s) => document.querySelector(s).getAttribute('data-lc-theme') === 'dark', banner);
  await context.close();
});

// --- 8. eventi ------------------------------------------------------------------------------------------------------------

const LISTEN = `<script>
  window.__ev = [];
  document.addEventListener('legal:ready', (e) => __ev.push(['ready', e.detail && e.detail.categories.analytics]));
  document.addEventListener('legal:consent', (e) => __ev.push(['consent', e.detail.categories.analytics]));
</script>`;

test('legal:ready sempre (null senza scelta); legal:consent al caricamento solo con emitOnLoad', async () => {
  let { page, context } = await pageWith(env, { config: CATS, before: LISTEN });
  await page.waitForFunction(() => window.__ev.length > 0);
  assert.deepEqual(await page.evaluate(() => window.__ev), [['ready', null]]);
  await context.close();

  ({ page, context } = await pageWith(env, { config: CATS, before: SAVED() + LISTEN }));
  await settle(page, 100);
  assert.deepEqual(await page.evaluate(() => window.__ev), [['ready', true]], 'senza emitOnLoad niente legal:consent');
  await context.close();

  ({ page, context } = await pageWith(env, { config: { ...CATS, emitOnLoad: true, __raw: 'onConsent: function (s) { window.__ev.push(["onConsent", s.categories.analytics]); },' }, before: SAVED() + LISTEN }));
  await settle(page, 100);
  assert.deepEqual(await page.evaluate(() => window.__ev), [['consent', true], ['onConsent', true], ['ready', true]]);
  assert.equal(await page.evaluate(() => window.legalConsent.has('analytics')), true);
  assert.equal(await page.evaluate(() => window.legalConsent.has('marketing')), false);
  await context.close();
});

// --- 9. categorie -----------------------------------------------------------------------------------------------------------

test('senza categorie né servizi né elementi: niente banner né pulsante, avviso in console su localhost', async () => {
  const { page, context } = await newPage(env, null);
  const warnings = [];
  page.on('console', (m) => m.type() === 'warning' && warnings.push(m.text()));
  await page.route('**/test-empty.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="it"><head><title>x</title>${LISTEN}<script>window.legalConsentConfig = { policyVersion: '1', cookiePolicyUrl: '/c' };</script><script src="/dist/cookie-banner.min.js"></script></head><body><p>x</p></body></html>` }),
  );
  await page.goto(env.base + '/test-empty.html');
  await settle(page, 100);
  assert.equal(await page.isVisible(banner), false);
  assert.equal(await page.locator('.lc-reopen').count(), 0);
  assert.ok(warnings.some((w) => /nessuna categoria/.test(w)), fmt(warnings));
  assert.deepEqual(await page.evaluate(() => window.__ev), [['ready', null]]);
  await context.close();
});

test('categorie trovate negli elementi della pagina: solo quelle', async () => {
  const { page, context } = await pageWith(env, { config: {}, body: '<iframe data-legal-category="marketing" data-legal-src="https://www.youtube.com/embed/x" title="Video"></iframe>' });
  await page.click(`${banner} [data-legal-action="settings"]`);
  assert.deepEqual(await page.$$eval(`${prefs} input[data-legal-category]`, (b) => b.map((x) => x.getAttribute('data-legal-category'))), ['necessary', 'marketing']);
  await context.close();
});

// --- 10. Consent Mode v2 ----------------------------------------------------------------------------------------------------

test('Consent Mode: con lo snippet inline il default non viene inviato due volte; consentDefaultSnippet dalla build ESM', async () => {
  const { page, context } = await newPage(env, null);
  await page.route('**/test-gcm.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="it"><head><title>x</title>
        <script type="module">
          import { consentDefaultSnippet, init } from '/dist/cookie-banner.esm.js';
          const s = document.createElement('script'); s.textContent = consentDefaultSnippet({ waitForUpdate: 700 }); document.head.append(s);
          init({ policyVersion: '1', cookiePolicyUrl: '/c', categories: ['analytics'], googleConsentMode: true });
        </script></head><body><p>x</p></body></html>`,
    }),
  );
  await page.goto(env.base + '/test-gcm.html');
  await settle(page, 100);
  const dl = await page.evaluate(() => window.dataLayer.map((a) => Array.from(a)));
  assert.equal(dl.filter((a) => a[0] === 'consent' && a[1] === 'default').length, 1, fmt(dl));
  assert.equal(dl[0][2].wait_for_update, 700, 'resta il default del sito');
  await page.click(`${banner} [data-legal-action="accept"]`);
  const last = await page.evaluate(() => Array.from(window.dataLayer.at(-1)));
  assert.deepEqual(last.slice(0, 2), ['consent', 'update']);
  await context.close();
});

// --- 11. credito, tipi di memoria, conteggio ---------------------------------------------------------------------------------

test('credito: creditUrl e creditUtm ignorati, link fisso; credit: false lo toglie; il logo resta', async () => {
  const { page, context, errors } = await pageWith(env, { config: { ...CATS, credit: true, creditUrl: 'https://sitoanorma.it/?ref=prova', creditUtm: false } });
  assert.equal(await page.getAttribute(`${prefs} .lc-credit a`, 'href'), 'https://sitoanorma.it/?utm_source=banner&utm_medium=referral');
  const off = await pageWith(env, { config: { ...CATS, credit: false } });
  assert.equal(await off.page.locator('.lc-credit').count(), 0);
  await off.context.close();
  assert.equal(await page.locator(`${banner} .lc-logo, ${prefs} .lc-logo`).count(), 2, 'logo ancora nel banner e nelle preferenze');
  assert.deepEqual(errors, []);
  await context.close();
});

test('servizi: colonna «Cookie e storage», tipo mostrato, conteggio dei servizi', async () => {
  const services = [
    { id: 'a', name: 'Servizio A', category: 'analytics', cookies: [{ name: '_a', duration: '1 anno' }, { name: 'a-cache', duration: 'persistente', type: 'localStorage' }] },
    { id: 'b', name: 'Servizio B', category: 'analytics', cookies: [{ name: '_b', duration: '1 giorno' }] },
  ];
  const { page, context } = await pageWith(env, { config: { services } });
  await page.click(`${banner} [data-legal-action="settings"]`);
  const sums = await page.$$eval(`${prefs} summary`, (s) => s.map((x) => x.textContent));
  assert.deepEqual(sums, ['Servizi e cookie (1 servizio)', 'Servizi e cookie (2 servizi)']);
  await page.$$eval(`${prefs} details`, (ds) => ds.forEach((d) => (d.open = true)));
  const a = await page.$eval(`${prefs} [data-legal-service="a"] table`, (t) => Array.from(t.rows).map((r) => Array.from(r.cells).map((c) => c.textContent)));
  assert.deepEqual(a, [['Cookie e storage', 'Tipo', 'Durata'], ['_a', 'Cookie', '1 anno'], ['a-cache', 'localStorage', 'persistente']]);
  const b = await page.$eval(`${prefs} [data-legal-service="b"] thead`, (t) => t.textContent);
  assert.equal(b, 'Cookie e storageDurata', 'senza type nessuna colonna Tipo');
  const v = await axe(page, prefs);
  assert.deepEqual(v, [], fmt(v));
  await context.close();
});
