/** Dichiarazione dei servizi: <script type="application/json" data-legal="cookie-declaration">. */
import type { Category, Declaration, Service, StorageType } from './types.ts';
import { STANDARD_VERSION, isCategory } from './state.ts';

export const STORAGE_TYPES: readonly StorageType[] = ['cookie', 'localStorage', 'sessionStorage', 'indexedDB'];
export const isStorageType = (t: unknown): t is StorageType => typeof t === 'string' && (STORAGE_TYPES as readonly string[]).includes(t);

export const DECLARATION_SELECTOR = 'script[type="application/json"][data-legal="cookie-declaration"]';

/** Tiene solo i campi dello standard e scarta le voci senza id, nome o categoria valida. */
export function cleanServices(input: unknown): Service[] {
  if (!Array.isArray(input)) return [];
  const out: Service[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const s = raw as Record<string, unknown>;
    if (typeof s.id !== 'string' || typeof s.name !== 'string' || !isCategory(s.category)) continue;
    const svc: Service = { id: s.id, name: s.name, category: s.category };
    for (const k of ['provider', 'purpose', 'country', 'transfer', 'policy'] as const) if (typeof s[k] === 'string') svc[k] = s[k] as string;
    // storage[] è l'altro modo di indicare lo spazio nel browser: qui diventa una voce di cookies[] con il suo tipo.
    const storage = Array.isArray(s.storage) ? s.storage.filter((c) => !!c && c.type !== 'cookie' && isStorageType(c.type)) : [];
    if (Array.isArray(s.cookies) || storage.length) {
      svc.cookies = [...(Array.isArray(s.cookies) ? s.cookies : []), ...storage]
        .filter((c): c is { name: string; duration?: unknown; purpose?: unknown; type?: unknown } => !!c && typeof c === 'object' && typeof (c as { name?: unknown }).name === 'string')
        .map((c) => ({
          name: c.name,
          duration: typeof c.duration === 'string' ? c.duration : '',
          ...(typeof c.purpose === 'string' ? { purpose: c.purpose } : {}),
          ...(isStorageType(c.type) ? { type: c.type } : {}),
        }));
    }
    out.push(svc);
  }
  return out;
}

/** true per una data vera nel formato AAAA-MM-GG. */
export function isDate(v: string): boolean {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(v) ? Date.parse(v) : NaN;
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(v);
}

/** `updated` resta solo se è una data: una versione come "v3" non deve stare lì (SPEC, sezione 12). */
export function buildDeclaration(services: Service[], updated?: string): Declaration {
  const d: Declaration = { v: STANDARD_VERSION, services: cleanServices(services) };
  if (updated && isDate(updated)) d.updated = updated;
  return d;
}

export function parseDeclaration(json: string | null | undefined): Declaration | null {
  if (!json) return null;
  try {
    const o = JSON.parse(json) as Record<string, unknown>;
    if (!o || typeof o !== 'object') return null;
    return { v: typeof o.v === 'string' ? o.v : STANDARD_VERSION, ...(typeof o.updated === 'string' ? { updated: o.updated } : {}), services: cleanServices(o.services) };
  } catch {
    return null;
  }
}

export function byCategory(services: Service[]): Record<Category, Service[]> {
  const out: Record<Category, Service[]> = { necessary: [], preferences: [], analytics: [], marketing: [] };
  for (const s of services) out[s.category].push(s);
  return out;
}

/** Il JSON da mettere nello <script> (con "<" protetto, così non chiude lo script). */
export function declarationJson(d: Declaration): string {
  return JSON.stringify(d, null, 2).replace(/</g, '\\u003c');
}
