import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COOKIE_NAME,
  addMonths,
  cookieDomains,
  cookieString,
  createState,
  isStillValid,
  matchCookieNames,
  newest,
  normalizeCategories,
  parseState,
  randomId,
  readCookie,
  revoked,
} from '../../src/state.ts';

const NOW = new Date('2026-11-28T10:00:00Z');

test('normalizeCategories: solo true esplicito, necessary sempre true', () => {
  assert.deepEqual(normalizeCategories({ analytics: 'yes', marketing: 1, preferences: true, necessary: false }), {
    necessary: true,
    preferences: true,
    analytics: false,
    marketing: false,
  });
  assert.deepEqual(normalizeCategories(null), { necessary: true, preferences: false, analytics: false, marketing: false });
});

test('createState: forma dello SPEC', () => {
  const s = createState({ analytics: true }, '2026-11-01', NOW, 'a1b2c3');
  assert.deepEqual(s, {
    v: '0.1',
    id: 'a1b2c3',
    at: '2026-11-28T10:00:00Z',
    policy: '2026-11-01',
    categories: { necessary: true, preferences: false, analytics: true, marketing: false },
  });
  assert.match(randomId(), /^[0-9a-f]{16}$/);
});

test('parseState: JSON valido, malformato, campi mancanti', () => {
  const s = createState({ marketing: true }, 'p1', NOW, 'x');
  assert.deepEqual(parseState(JSON.stringify(s)), s);
  assert.equal(parseState(null), null);
  assert.equal(parseState('{'), null);
  assert.equal(parseState('"x"'), null);
  assert.equal(parseState(JSON.stringify({ ...s, at: 'ieri' })), null);
  assert.equal(parseState(JSON.stringify({ ...s, categories: undefined })), null);
  // valori non booleani non diventano consenso
  const odd = parseState(JSON.stringify({ ...s, categories: { analytics: 'true' } }));
  assert.equal(odd?.categories.analytics, false);
});

test('addMonths: mesi di calendario', () => {
  assert.equal(addMonths(new Date('2026-01-31T00:00:00Z'), 1).toISOString(), '2026-02-28T00:00:00.000Z');
  assert.equal(addMonths(new Date('2026-05-28T10:00:00Z'), 6).toISOString(), '2026-11-28T10:00:00.000Z');
  assert.equal(addMonths(new Date('2026-08-31T00:00:00Z'), 6).toISOString(), '2027-02-28T00:00:00.000Z');
});

test('isStillValid: versione della policy e rinnovo dopo 6 mesi', () => {
  const s = createState({}, '2026-11-01', new Date('2026-06-01T00:00:00Z'));
  assert.equal(isStillValid(s, { policy: '2026-11-01', maxAgeMonths: 6, now: new Date('2026-11-30T23:59:59Z') }), true);
  assert.equal(isStillValid(s, { policy: '2026-11-01', maxAgeMonths: 6, now: new Date('2026-12-01T00:00:00Z') }), false);
  assert.equal(isStillValid(s, { policy: '2026-12-15', maxAgeMonths: 6, now: NOW }), false);
});

test('newest: vince la scelta più recente', () => {
  const a = createState({}, 'p', new Date('2026-01-01T00:00:00Z'));
  const b = createState({ analytics: true }, 'p', new Date('2026-02-01T00:00:00Z'));
  assert.equal(newest(a, b), b);
  assert.equal(newest(b, a), b);
  assert.equal(newest(null, a), a);
  assert.equal(newest(a, null), a);
});

test('cookieString: prima parte, SameSite=Lax, Secure solo in https, 6 mesi', () => {
  const s = createState({}, 'p', NOW, 'id');
  const c = cookieString(s, { secure: true, maxAgeMonths: 6, now: NOW });
  assert.ok(c.startsWith(`${COOKIE_NAME}=`));
  assert.match(c, /; Path=\/; /);
  assert.match(c, /; SameSite=Lax/);
  assert.match(c, /; Secure$/);
  assert.match(c, /Expires=Fri, 28 May 2027 10:00:00 GMT/);
  const maxAge = Number(/Max-Age=(\d+)/.exec(c)![1]);
  assert.equal(maxAge, (Date.parse('2027-05-28T10:00:00Z') - NOW.getTime()) / 1000);
  assert.doesNotMatch(cookieString(s, { secure: false, maxAgeMonths: 6, now: NOW }), /Secure/);
  assert.match(cookieString(s, { secure: false, domain: '.esempio.it', maxAgeMonths: 6, now: NOW }), /; Domain=\.esempio\.it/);
  // il valore torna indietro uguale
  const value = c.split(';')[0]!.slice(COOKIE_NAME.length + 1);
  assert.deepEqual(parseState(readCookie(`a=1; ${COOKIE_NAME}=${value}; b=2`, COOKIE_NAME)), s);
});

test('readCookie: assente o malformato', () => {
  assert.equal(readCookie('a=1; b=2', 'c'), null);
  assert.equal(readCookie('c=%E0%A4%A', 'c'), null);
  assert.equal(readCookie('c=x%20y', 'c'), 'x y');
});

test('matchCookieNames: schemi con *, mai il cookie del consenso', () => {
  const header = `_ga=1; _ga_ABC=2; _gid=3; _hjSessionUser_123=4; other=5; ${COOKIE_NAME}=x`;
  assert.deepEqual(matchCookieNames(header, ['_ga', '_ga_*', '_hjSessionUser_*', COOKIE_NAME]), ['_ga', '_ga_ABC', '_hjSessionUser_123']);
  assert.deepEqual(matchCookieNames('a.b=1', ['a.b']), ['a.b']);
  assert.deepEqual(matchCookieNames('axb=1', ['a.b']), []);
});

test('cookieDomains: host e domini padre', () => {
  assert.deepEqual(cookieDomains('www.shop.esempio.it'), [undefined, '.www.shop.esempio.it', '.shop.esempio.it', '.esempio.it']);
  assert.deepEqual(cookieDomains('localhost'), [undefined]);
  assert.deepEqual(cookieDomains('127.0.0.1'), [undefined]);
});

test('revoked: categorie tolte', () => {
  const all = normalizeCategories({ preferences: true, analytics: true, marketing: true });
  assert.deepEqual(revoked(all, normalizeCategories({ analytics: true })), ['preferences', 'marketing']);
  assert.deepEqual(revoked(null, all), []);
});

test('isStillValid: una data nel futuro (orologio sbagliato) non vale', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  const at = (d: string) => ({ ...createState({}, 'p'), at: d });
  assert.equal(isStillValid(at('2099-01-01T00:00:00Z'), { policy: 'p', maxAgeMonths: 6, now }), false);
  assert.equal(isStillValid(at('2026-12-01T10:00:00Z'), { policy: 'p', maxAgeMonths: 6, now }), true, 'pochi minuti o ore di scarto sì');
});

test('matchCookieNames: uno schema di soli asterischi non cancella tutto', () => {
  assert.deepEqual(matchCookieNames('sessione=1; _ga=2', ['*', '**', ' ']), []);
});
