/** Opzioni normalizzate: funzioni pure, senza DOM, provate dai test unitari. */
import type { Category, Config, ReopenPosition } from './types.ts';
import { CATEGORIES } from './state.ts';

export const DEFAULT_DARK_SELECTOR = 'html.dark';

export interface ReopenSettings {
  position: ReopenPosition;
  label: boolean;
}

/** Pulsante di riapertura: null se spento. Solo logo/icona salvo label: true. Predefinito 'bottom-right' solo con brand 'sitoanorma'. */
export function reopenSettings(config: Pick<Config, 'reopenButton' | 'brand'>): ReopenSettings | null {
  const r = config.reopenButton;
  if (r === false) return null;
  const fallback: ReopenPosition = config.brand === 'sitoanorma' ? 'bottom-right' : 'bottom-left';
  if (r === 'bottom-left' || r === 'bottom-right') return { position: r, label: false };
  if (r && typeof r === 'object') {
    const position = r.position === 'bottom-left' || r.position === 'bottom-right' ? r.position : fallback;
    return { position, label: r.label === true };
  }
  return { position: fallback, label: false };
}

/**
 * Categorie da mostrare: quelle di `categories` se indicate, altrimenti quelle usate dai servizi e dagli elementi della
 * pagina. "necessary" c'è sempre. Senza nessuna categoria trovata restano solo i necessari (niente banner).
 */
export function pickCategories(configured: Category[] | undefined, used: Iterable<string>): Category[] {
  if (configured) return CATEGORIES.filter((c) => c === 'necessary' || configured.includes(c));
  const u = new Set(used);
  return CATEGORIES.filter((c) => c === 'necessary' || u.has(c));
}

/**
 * Durata della scelta: le linee guida cookie del Garante (10 giugno 2021, parr. 6.2 e 7.1) chiedono di non riproporre il
 * banner prima di 6 mesi, salvo cambi delle condizioni o cookie cancellati. Sotto i 6 mesi solo un avviso (la scelta resta
 * del titolare); oltre i 12 un tetto, perché una scelta che non si rinnova mai non è più un consenso attuale.
 */
export const MIN_SUGGESTED_MONTHS = 6;
export const MAX_MONTHS = 12;

const rawMonths = (v: unknown): number => {
  const n = typeof v === 'string' || typeof v === 'number' ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.max(1, Math.round(n)) : 0;
};

/** Durata della scelta in mesi interi, da 1 a 12; 6 se manca o non è un numero positivo. Accetta anche un numero scritto come testo. */
export function monthsOf(v: unknown): number {
  const n = rawMonths(v);
  return n ? Math.min(MAX_MONTHS, n) : 6;
}

/** Avviso per la console su `maxAgeMonths`, null se il valore va bene o manca. */
export function monthsNotice(v: unknown): string | null {
  const n = rawMonths(v);
  if (n > MAX_MONTHS) return `[sitoanorma] maxAgeMonths: ${n} mesi ridotti a ${MAX_MONTHS}. La scelta va rinnovata almeno una volta l'anno.`;
  if (n && n < MIN_SUGGESTED_MONTHS)
    return `[sitoanorma] maxAgeMonths: ${n} ${n === 1 ? 'mese' : 'mesi'}. Le linee guida cookie del Garante (10/06/2021, parr. 6.2 e 7.1) chiedono di non riproporre il banner prima di 6 mesi, salvo cambi delle condizioni: valuta 6.`;
  return null;
}

/** true se `url` porta alla pagina aperta (stesso percorso, senza contare lo slash finale e i parametri). */
export function samePage(current: string, url: string | undefined): boolean {
  if (!url) return false;
  try {
    const a = new URL(current);
    const b = new URL(url, current);
    const path = (u: URL) => u.pathname.replace(/\/(?:index\.html)?$/, '') || '/';
    // "/#cookie" è una sezione della home: vale solo quando si è su quella sezione.
    return a.origin === b.origin && path(a) === path(b) && (!b.hash || a.hash === b.hash);
  } catch {
    return false;
  }
}

/** Host di sviluppo: localhost, 127.0.0.1, ::1 e *.local. */
export function isDevHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h.endsWith('.localhost') || h.endsWith('.local');
}

/** Esegue `fn` al massimo una volta ogni `ms` millisecondi, con un'ultima chiamata alla fine della raffica. */
export function throttle(fn: () => void, ms: number, timer: { set: typeof setTimeout; clear: typeof clearTimeout } = { set: setTimeout, clear: clearTimeout }): () => void {
  let last = -Infinity;
  let pending: ReturnType<typeof setTimeout> | null = null;
  return () => {
    const now = Date.now();
    const wait = last + ms - now;
    if (wait <= 0) {
      if (pending) timer.clear(pending);
      pending = null;
      last = now;
      fn();
    } else if (!pending) {
      pending = timer.set(() => {
        pending = null;
        last = Date.now();
        fn();
      }, wait);
    }
  };
}
