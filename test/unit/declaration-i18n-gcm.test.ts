import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDeclaration, byCategory, cleanServices, declarationJson, parseDeclaration } from '../../src/declaration.ts';
import { DICTIONARIES, format, getTexts, joinList, pickLang } from '../../src/i18n/index.ts';
import { signals } from '../../src/gcm.ts';
import type { Texts } from '../../src/types.ts';

const GA = {
  id: 'google-analytics',
  name: 'Google Analytics 4',
  category: 'analytics' as const,
  provider: 'Google Ireland Ltd',
  country: 'IE',
  transfer: 'US (Data Privacy Framework)',
  cookies: [{ name: '_ga', duration: '2 anni' }],
  policy: 'https://policies.google.com/privacy',
};

test('storage[] vale come cookies[] con type; updated solo se è una data', () => {
  const s = { id: 'x', name: 'X', category: 'marketing', storage: [{ type: 'localStorage', name: 'x_id', purpose: 'Id' }, { type: 'cookie', name: 'no' }, { type: 'sessionStorage' }, null] };
  assert.deepEqual(cleanServices([s])[0]!.cookies, [{ name: 'x_id', duration: '', purpose: 'Id', type: 'localStorage' }]);
  assert.deepEqual(cleanServices([{ ...s, cookies: [{ name: '_x', duration: '1 anno' }] }])[0]!.cookies!.map((c) => c.name), ['_x', 'x_id']);
  assert.equal(buildDeclaration([GA], '2026-11-01').updated, '2026-11-01');
  for (const v of ['v3', '2026-13-01', '2026-02-30', '01/11/2026', '7']) assert.equal('updated' in buildDeclaration([GA], v), false, v);
});

test('buildDeclaration: forma dello SPEC', () => {
  assert.deepEqual(buildDeclaration([GA], '2026-11-01'), { v: '0.1', updated: '2026-11-01', services: [GA] });
});

test('cleanServices: scarta voci non valide e campi estranei', () => {
  const out = cleanServices([GA, { id: 'x', name: 'X', category: 'pubblicità' }, null, 'a', { id: 'y', name: 'Y', category: 'marketing', extra: 1, cookies: [{ name: 'c' }, 3] }]);
  assert.deepEqual(out, [GA, { id: 'y', name: 'Y', category: 'marketing', cookies: [{ name: 'c', duration: '' }] }]);
  assert.deepEqual(cleanServices('no'), []);
});

test('declarationJson: andata e ritorno, "<" non chiude lo script', () => {
  const d = buildDeclaration([{ ...GA, name: '</script><b>' }], '2026-11-01');
  const json = declarationJson(d);
  assert.ok(!json.includes('<'));
  assert.deepEqual(parseDeclaration(json), d);
  assert.equal(parseDeclaration('{'), null);
});

test('byCategory', () => {
  const g = byCategory([GA, { id: 'yt', name: 'YouTube', category: 'marketing' }]);
  assert.equal(g.analytics.length, 1);
  assert.equal(g.marketing.length, 1);
  assert.equal(g.necessary.length, 0);
});

test('i18n: lingua da config o da <html lang>, italiano predefinito', () => {
  assert.equal(pickLang(undefined, 'en-GB'), 'en');
  assert.equal(pickLang('it', 'en'), 'it');
  assert.equal(pickLang(undefined, 'fr'), 'it');
  assert.equal(pickLang(undefined, undefined), 'it');
});

test('i18n: stesse chiavi in tutte le lingue', () => {
  const keys = (t: Texts) => Object.keys(t).sort();
  for (const [lang, t] of Object.entries(DICTIONARIES)) {
    assert.deepEqual(keys(t), keys(DICTIONARIES.it!), lang);
    assert.deepEqual(Object.keys(t.categories).sort(), ['analytics', 'marketing', 'necessary', 'preferences'], lang);
    for (const s of Object.values(t)) if (typeof s === 'string') assert.ok(s.length > 0 || false, lang);
  }
});

test('i18n: testi sovrascrivibili, anche solo in parte', () => {
  const t = getTexts('it', { accept: 'Va bene', categories: { analytics: { label: 'Misure' } }, purposes: { marketing: 'pubblicità' } });
  assert.equal(t.accept, 'Va bene');
  assert.equal(t.reject, 'Rifiuta tutto');
  assert.equal(t.categories.analytics.label, 'Misure');
  assert.ok(t.categories.analytics.description.length > 0);
  assert.equal(t.purposes.marketing, 'pubblicità');
  assert.equal(DICTIONARIES.it!.accept, 'Accetta tutto', 'il dizionario non cambia');
});

test('i18n: «Rifiuta» e «Accetta» di lunghezza simile (pari evidenza anche nel testo)', () => {
  for (const t of Object.values(DICTIONARIES)) assert.ok(Math.abs(t.accept.length - t.reject.length) <= 3);
});

test('format e joinList', () => {
  assert.equal(format('Ciao {nome}, {altro}', { nome: 'Ada' }), 'Ciao Ada, {altro}');
  assert.equal(joinList(['a'], 'e'), 'a');
  assert.equal(joinList(['a', 'b', 'c'], 'e'), 'a, b e c');
});

test('Consent Mode v2: segnali per categoria', () => {
  assert.deepEqual(signals({ necessary: true, preferences: false, analytics: true, marketing: false }), {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
    functionality_storage: 'denied',
    personalization_storage: 'denied',
    security_storage: 'granted',
  });
  const m = signals({ necessary: true, preferences: true, analytics: false, marketing: true });
  assert.equal(m.ad_storage, 'granted');
  assert.equal(m.ad_user_data, 'granted');
  assert.equal(m.ad_personalization, 'granted');
  assert.equal(m.functionality_storage, 'granted');
  assert.equal(m.analytics_storage, 'denied');
});
