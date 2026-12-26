import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { isDevHost, pickCategories, reopenSettings, throttle, monthsNotice, monthsOf, samePage } from '../../src/options.ts';
import { consentDefault, consentDefaultSnippet, defaultCommands, hasConsentDefault } from '../../src/gcm.ts';
import { cleanServices } from '../../src/declaration.ts';
import { DICTIONARIES, getTexts } from '../../src/i18n/index.ts';

const root = new URL('../../', import.meta.url);
const css = readFileSync(new URL('src/styles.css', root), 'utf8');

// --- 1-3. Brand, intestazione, pulsante di riapertura ----------------------------------------------------------------

test('reopenSettings: predefinito bottom-right solo con brand sitoanorma, stringhe, oggetto, false', () => {
  assert.deepEqual(reopenSettings({ brand: 'sitoanorma' }), { position: 'bottom-right', label: false });
  assert.deepEqual(reopenSettings({}), { position: 'bottom-left', label: false });
  assert.deepEqual(reopenSettings({ brand: 'none' }), { position: 'bottom-left', label: false });
  assert.deepEqual(reopenSettings({ reopenButton: 'bottom-right' }), { position: 'bottom-right', label: false });
  assert.deepEqual(reopenSettings({ reopenButton: { label: true }, brand: 'sitoanorma' }), { position: 'bottom-right', label: true });
  assert.equal(reopenSettings({ reopenButton: false, brand: 'sitoanorma' }), null);
  assert.deepEqual(reopenSettings({ reopenButton: { label: false }, brand: 'sitoanorma' }), { position: 'bottom-right', label: false });
  assert.deepEqual(reopenSettings({ reopenButton: { position: 'bottom-left', label: false } }), { position: 'bottom-left', label: false });
});

test('throttle: una chiamata subito, una sola alla fine della raffica', async () => {
  let n = 0;
  const f = throttle(() => n++, 30);
  f();
  f();
  f();
  assert.equal(n, 1);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(n, 2);
});

// --- 4. Animazioni e 1. specificità del CSS ------------------------------------------------------------------------------

/** Regole di primo livello e dentro @media/@supports: [prelude, selettori]. */
function selectors(text: string): { sel: string; media: string[] }[] {
  const out: { sel: string; media: string[] }[] = [];
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const stack: string[] = [];
  let buf = '';
  for (const ch of clean) {
    if (ch === '{') {
      const pre = buf.trim();
      buf = '';
      if (pre.startsWith('@')) stack.push(pre);
      else {
        for (const s of pre.split(/,(?![^(]*\))/)) out.push({ sel: s.trim(), media: [...stack] });
        stack.push('rule');
      }
    } else if (ch === '}') {
      stack.pop();
      buf = '';
    } else if (ch === ';' ) buf = '';
    else buf += ch;
  }
  return out;
}

const ROOT_CLASSES = ['lc', 'lc-banner', 'lc-prefs', 'lc-reopen', 'lc-reopen-icon', 'lc-ph'];

/** Specificità (classi, attributi, pseudo-classi) di un selettore composto, senza il contenuto di :where(). */
function specificity(sel: string): number {
  let s = sel;
  // :where(...) annidati: si toglie il contenuto con le parentesi bilanciate.
  for (let i = s.indexOf(':where('); i >= 0; i = s.indexOf(':where(')) {
    let depth = 0;
    let j = i + 6;
    for (; j < s.length; j++) {
      if (s[j] === '(') depth++;
      else if (s[j] === ')' && --depth === 0) break;
    }
    s = s.slice(0, i) + s.slice(j + 1);
  }
  s = s.replace(/::[\w-]+/g, '');
  return (s.match(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g) ?? []).length;
}

test('CSS: le regole sull\'elemento .lc non superano la specificità di una classe (una regola .lc del sito vince)', () => {
  const bad = selectors(css)
    .map((r) => r.sel)
    .filter((s) => s && !s.startsWith('@') && !/^(from|to|\d)/.test(s))
    .filter((s) => !/[\s>+~]/.test(s.replace(/\([^)]*\)/g, ''))) // solo selettori composti: toccano l'elemento stesso
    .filter((s) => ROOT_CLASSES.some((c) => new RegExp(`(^|[^\\w-])\\.${c}(?![\\w-])`).test(s.replace(/:where\([^)]*\)/g, ''))))
    .filter((s) => s !== '.lc[hidden]') // display: none !important voluto
    .filter((s) => specificity(s) > 1);
  assert.deepEqual(bad, []);
});

test('CSS: il brand non imposta colori, font né bordi; il logo ha un colore fisso', () => {
  assert.doesNotMatch(css, /data-lc-brand/);
  assert.match(css, /--lc-brand-name-color/);
  assert.match(css, /--lc-brand-name-size/);
  const dom = readFileSync(new URL('src/dom.ts', root), 'utf8');
  assert.match(dom, /fill: '#1a56db'/);
});

test('CSS: animazioni e transizioni solo dentro prefers-reduced-motion: no-preference, con --lc-duration e --lc-ease', () => {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const outside = clean.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/, '');
  assert.doesNotMatch(outside, /(^|[\s;{])(animation|transition)\s*:/);
  const inside = clean.slice(clean.indexOf('@media (prefers-reduced-motion: no-preference)'));
  assert.match(inside, /var\(--lc-duration\) var\(--lc-ease\)/);
  assert.match(inside, /@starting-style/);
  assert.match(inside, /allow-discrete/);
  assert.match(inside, /lc-out/);
  assert.match(inside, /\.lc-btn:active, \.lc-x:active \{ transform: scale/);
  // niente proprietà che spostano la pagina nei keyframes
  for (const k of clean.match(/@keyframes [\w-]+ \{[^}]*\}/g) ?? []) assert.doesNotMatch(k, /(margin|top|left|height|width)\s*:/, k);
});

// --- 9. Categorie ---------------------------------------------------------------------------------------------------------

test('pickCategories: indicate, trovate, oppure solo i necessari', () => {
  assert.deepEqual(pickCategories(['marketing'], ['analytics']), ['necessary', 'marketing']);
  assert.deepEqual(pickCategories(undefined, ['marketing', 'analytics', 'x']), ['necessary', 'analytics', 'marketing']);
  assert.deepEqual(pickCategories(undefined, []), ['necessary'], 'nessuna categoria trovata: non si propongono tutte');
});

test('isDevHost: localhost, 127.0.0.1, ::1, *.local', () => {
  for (const h of ['localhost', '127.0.0.1', '[::1]', 'sito.local', 'app.localhost']) assert.ok(isDevHost(h), h);
  for (const h of ['esempio.it', 'local.esempio.it', '10.0.0.1']) assert.ok(!isDevHost(h), h);
});

// --- 10. Consent Mode v2 -------------------------------------------------------------------------------------------------

test('hasConsentDefault: array e oggetti arguments', () => {
  const args = (function (..._a: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    return arguments;
  })('consent', 'default', {});
  assert.equal(hasConsentDefault([args]), true);
  assert.equal(hasConsentDefault([['consent', 'default', {}]]), true);
  assert.equal(hasConsentDefault([['consent', 'update', {}], { event: 'x' }, null]), false);
  assert.equal(hasConsentDefault(undefined), false);
});

test('consentDefaultSnippet: JavaScript valido che mette nel dataLayer lo stesso default del banner', () => {
  const w: { dataLayer?: unknown[] } = {};
  runInNewContext(consentDefaultSnippet({ waitForUpdate: 800, urlPassthrough: true }), { window: w, get dataLayer() { return w.dataLayer; } });
  const dl = JSON.parse(JSON.stringify((w.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))) as unknown[][];
  assert.deepEqual(dl, defaultCommands({ waitForUpdate: 800, urlPassthrough: true }));
  assert.equal((dl[0]![2] as Record<string, unknown>).analytics_storage, 'denied');
  assert.equal((dl[0]![2] as Record<string, unknown>).wait_for_update, 800);
  assert.ok(hasConsentDefault(w.dataLayer));
  assert.doesNotMatch(consentDefaultSnippet(), /<\/script/i);
});

test('consentDefault: non reinvia il default se il sito l\'ha già messo inline', () => {
  const w = { dataLayer: [['consent', 'default', { analytics_storage: 'denied' }]] } as unknown as Window & { dataLayer: unknown[] };
  assert.equal(consentDefault(w, {}), false);
  assert.equal(w.dataLayer.length, 1);
  const empty = {} as Window & { dataLayer?: unknown[] };
  assert.equal(consentDefault(empty, {}), true);
  assert.equal(empty.dataLayer!.length, 2, 'default + ads_data_redaction');
});

// --- 11. Credito, tipi di memoria, contatore -----------------------------------------------------------------------------

test('credito 0.22: testo fisso fuori dai dizionari, classe .lc-credit nel CSS', () => {
  for (const d of Object.values(DICTIONARIES)) assert.equal('credit' in d! || 'creditBrand' in d!, false);
  assert.match(css, /\.lc-credit a \{/);
});

test('font del look sitoanorma: IBM Plex Sans, Variable e var(--font-plex) di Astro, senza @font-face', () => {
  assert.match(css, /--lc-font: "IBM Plex Sans", "IBM Plex Sans Variable", var\(--font-plex, system-ui\)/);
  assert.doesNotMatch(css, /@font-face|@import|url\(/);
});

test('servizi: il campo type di ogni voce resta se valido', () => {
  const [s] = cleanServices([{ id: 'a', name: 'A', category: 'analytics', cookies: [{ name: 'k', duration: '1', type: 'localStorage' }, { name: 'c', duration: '1', type: 'boh' }] }]);
  assert.deepEqual(s!.cookies, [{ name: 'k', duration: '1', type: 'localStorage' }, { name: 'c', duration: '1' }]);
});

test('testi: colonna «Cookie e storage», tipi di memoria e conteggio dei servizi', () => {
  assert.equal(DICTIONARIES.it!.cookieName, 'Cookie e storage');
  assert.equal(DICTIONARIES.en!.cookieName, 'Cookie and storage');
  for (const t of Object.values(DICTIONARIES)) {
    assert.deepEqual(Object.keys(t.storageTypes).sort(), ['cookie', 'indexedDB', 'localStorage', 'sessionStorage']);
    assert.match(t.serviceCount, /\{n\}/);
  }
  assert.equal(getTexts('it', { storageTypes: { localStorage: 'Memoria locale' } }).storageTypes.cookie, 'Cookie');
});

// --- 6. Tipi dell'export ./css -------------------------------------------------------------------------------------------

test('package.json: ogni export ha i tipi, ./css compreso', () => {
  const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  for (const [k, v] of Object.entries(pkg.exports as Record<string, unknown>)) {
    if (k === './package.json') continue;
    const types = (v as { types?: string }).types;
    assert.ok(types, `${k} senza types`);
    if (existsSync(new URL('dist/', root))) assert.ok(existsSync(new URL(types!, root)), `${types} manca in dist (npm run build)`);
  }
  assert.equal(pkg.exports['./css'].default, './dist/cookie-banner.css');
});

test('CSS: look sitoanorma senza attributo, look neutral con data-lc-look, entrambi dentro :where()', () => {
  const root = css.slice(css.indexOf(':where(.lc) {'), css.indexOf('}', css.indexOf(':where(.lc) {')));
  assert.match(root, /--lc-accent: #1a56db/);
  assert.match(root, /--lc-fg: #0b1f4d/);
  assert.match(root, /--lc-surface: #f2f6fe/);
  assert.match(root, /--lc-font: "IBM Plex Sans", "IBM Plex Sans Variable", var\(--font-plex, system-ui\), system-ui/);
  assert.match(css, /:where\(\.lc\[data-lc-look="neutral"\]\) \{[^}]*--lc-font: system-ui/);
  assert.match(css, /:where\(\.lc\[data-lc-look="neutral"\]\[data-lc-theme="dark"\]\)/);
  assert.match(css, /:where\(\.lc\[data-lc-look="neutral"\]:not\(\[data-lc-theme="light"\]\)\)/);
  // nessun font scaricato
  assert.doesNotMatch(css, /@font-face|@import|url\(/);
  // ogni regola che nomina data-lc-look lo fa dentro :where()
  for (const r of selectors(css)) if (r.sel.includes('data-lc-look')) assert.match(r.sel, /^:where\(/, r.sel);
});

test('0.22.0: lockScroll; credit attivo, creditUrl/creditUtm deprecati; link nofollow', () => {
  const types = readFileSync(new URL('src/types.ts', root), 'utf8');
  assert.match(types, /lockScroll\?: boolean;/);
  assert.doesNotMatch(types, /@deprecated[^\n]*\n  credit\?: boolean;/);
  assert.match(types, /@deprecated[^\n]*\n  creditUrl\?: string;/);
  const src = readFileSync(new URL('src/consent.ts', root), 'utf8') + readFileSync(new URL('src/ui.ts', root), 'utf8');
  assert.match(src, /config\.credit !== false/);
  assert.match(src, /rel: 'nofollow noopener', target: '_blank'/);
  assert.doesNotMatch(src, /creditUrl|creditUtm/);
  assert.match(src, /config\.lockScroll !== false/);
});

test('monthsOf: numeri, testo, valori non validi', () => {
  assert.deepEqual([undefined, null, 0, -1, NaN, Infinity, 'x', '6', 12, 0.2, 13, '1200'].map(monthsOf), [6, 6, 6, 6, 6, 6, 6, 6, 12, 1, 12, 12]);
});

test('monthsNotice: avviso sotto i 6 mesi e oltre i 12, niente tra 6 e 12', () => {
  for (const ok of [undefined, null, 'x', 0, 6, '6', 9, 12]) assert.equal(monthsNotice(ok), null, String(ok));
  for (const low of [1, 3, '5', 0.2]) assert.match(monthsNotice(low)!, /linee guida cookie del Garante.*6\.2 e 7\.1/, String(low));
  assert.match(monthsNotice(1200)!, /1200 mesi ridotti a 12/);
  assert.match(monthsNotice(13)!, /ridotti a 12/);
});

test('samePage: percorso uguale, slash finale, sezioni e altri siti', () => {
  const on = 'https://x.it/cookie-policy/?a=1';
  assert.equal(samePage(on, '/cookie-policy'), true);
  assert.equal(samePage(on, 'https://x.it/cookie-policy/'), true);
  assert.equal(samePage(on, 'https://y.it/cookie-policy'), false);
  assert.equal(samePage(on, undefined), false);
  assert.equal(samePage('https://x.it/', '/#cookie'), false);
  assert.equal(samePage('https://x.it/#cookie', '/#cookie'), true);
});
