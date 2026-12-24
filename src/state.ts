/** Stato del consenso: lettura, validazione e scrittura (localStorage + cookie di prima parte). Funzioni pure dove possibile. */
import type { Categories, Category, ConsentState } from './types.ts';

export const STANDARD_VERSION = '0.1';
export const STORAGE_KEY = 'legal-consent';
export const COOKIE_NAME = 'legal_consent';
export const CATEGORIES: readonly Category[] = ['necessary', 'preferences', 'analytics', 'marketing'];

export const isCategory = (c: unknown): c is Category => typeof c === 'string' && (CATEGORIES as readonly string[]).includes(c);

/** Solo `true` esplicito vale consenso; "necessary" è sempre true. */
export function normalizeCategories(input: unknown): Categories {
  const src = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const out = {} as Categories;
  for (const c of CATEGORIES) out[c] = c === 'necessary' || src[c] === true;
  return out;
}

/** Legge e valida un JSON di stato; null se mancante o malformato. */
export function parseState(raw: string | null | undefined): ConsentState | null {
  if (!raw) return null;
  let o: unknown;
  try {
    o = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!o || typeof o !== 'object') return null;
  const s = o as Record<string, unknown>;
  if (typeof s.at !== 'string' || Number.isNaN(Date.parse(s.at))) return null;
  if (!s.categories || typeof s.categories !== 'object') return null;
  return {
    v: typeof s.v === 'string' ? s.v : STANDARD_VERSION,
    id: typeof s.id === 'string' ? s.id : '',
    at: s.at,
    policy: typeof s.policy === 'string' ? s.policy : '',
    categories: normalizeCategories(s.categories),
  };
}

/** Aggiunge mesi di calendario (31 gen + 1 mese = 28/29 feb). */
export function addMonths(d: Date, months: number): Date {
  const r = new Date(d.getTime());
  const day = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + months);
  const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(day, last));
  return r;
}

export interface Validity {
  policy: string;
  maxAgeMonths: number;
  now?: Date;
}

/** La scelta vale se la versione della policy è la stessa e non sono passati `maxAgeMonths` mesi. */
export function isStillValid(s: ConsentState, o: Validity): boolean {
  if (s.policy !== o.policy) return false;
  const now = o.now ?? new Date();
  // Data nel futuro (orologio del dispositivo sbagliato al momento della scelta): la durata non si può calcolare. Un giorno di margine.
  if (Date.parse(s.at) > now.getTime() + 86_400_000) return false;
  return addMonths(new Date(s.at), o.maxAgeMonths).getTime() > now.getTime();
}

export function randomId(): string {
  const b = new Uint8Array(8);
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && c.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

// TODO(LEGAL-REVIEW): prova del consenso (GDPR art. 7.1). La scelta resta solo sul dispositivo (SPEC): l'id casuale serve
// a ritrovarla in un registro locale se il sito ne tiene uno; il banner non invia nulla a nessun server.
export function createState(categories: Partial<Categories>, policy: string, now = new Date(), id = randomId()): ConsentState {
  return { v: STANDARD_VERSION, id, at: now.toISOString().replace(/\.\d{3}Z$/, 'Z'), policy, categories: normalizeCategories(categories) };
}

/** Il più recente dei due (per `at`); serve quando localStorage e cookie non coincidono. */
export function newest(a: ConsentState | null, b: ConsentState | null): ConsentState | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(b.at) > Date.parse(a.at) ? b : a;
}

export interface CookieOptions {
  secure: boolean;
  domain?: string;
  maxAgeMonths: number;
  now?: Date;
}

/** Stringa per document.cookie: prima parte, SameSite=Lax, Secure in https, durata = maxAgeMonths. */
export function cookieString(s: ConsentState, o: CookieOptions): string {
  const now = o.now ?? new Date();
  const exp = addMonths(now, o.maxAgeMonths);
  const maxAge = Math.round((exp.getTime() - now.getTime()) / 1000);
  let c = `${COOKIE_NAME}=${encodeURIComponent(JSON.stringify(s))}; Path=/; Max-Age=${maxAge}; Expires=${exp.toUTCString()}; SameSite=Lax`;
  if (o.domain) c += `; Domain=${o.domain}`;
  if (o.secure) c += '; Secure';
  return c;
}

export function expiredCookieString(name: string, domain?: string): string {
  return `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${domain ? `; Domain=${domain}` : ''}`;
}

/** Valore di un cookie da document.cookie, già decodificato. */
export function readCookie(cookieHeader: string, name: string): string | null {
  for (const part of cookieHeader.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

/** Nomi che corrispondono a uno schema della dichiarazione ("_ga", "_ga_*", "_hjSession*"). Uno schema di soli asterischi non vale. */
export function matchNames(names: string[], patterns: string[]): string[] {
  const res = patterns.filter((p) => /[^*\s]/.test(p)).map((p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*+/g, '.*') + '$'));
  return names.filter((n) => res.some((r) => r.test(n)));
}

/** Nomi dei cookie presenti che corrispondono a uno schema, mai quello del consenso. */
export function matchCookieNames(cookieHeader: string, patterns: string[]): string[] {
  const names = cookieHeader.split(';').map((p) => p.split('=')[0]!.trim()).filter(Boolean);
  return matchNames(names, patterns).filter((n) => n !== COOKIE_NAME);
}

/** Domini su cui provare a cancellare un cookie: host senza Domain e ogni dominio padre (".a.b.it", ".b.it"). */
export function cookieDomains(host: string): (string | undefined)[] {
  const out: (string | undefined)[] = [undefined];
  if (/^[\d.]+$/.test(host) || !host.includes('.')) return out;
  const parts = host.split('.');
  for (let i = 0; i < parts.length - 1; i++) out.push('.' + parts.slice(i).join('.'));
  return out;
}

/** Categorie concesse prima e non più adesso. */
export function revoked(prev: Categories | null | undefined, next: Categories): Category[] {
  if (!prev) return [];
  return CATEGORIES.filter((c) => prev[c] && !next[c]);
}
