/** Opzioni normalizzate: funzioni pure, senza DOM, provate dai test unitari. */
import type { Category, Config, ReopenPosition } from './types.ts';
import { CATEGORIES } from './state.ts';

export const CREDIT_URL = 'https://sitoanorma.it/?utm_source=banner&utm_medium=credit';
export const CREDIT_URL_PLAIN = 'https://sitoanorma.it/';
export const DEFAULT_DARK_SELECTOR = 'html.dark';

export interface ReopenSettings {
  position: ReopenPosition;
  label: boolean;
}

/** Pulsante di riapertura: null se spento. Predefinito 'bottom-right' solo con brand 'sitoanorma'. */
export function reopenSettings(config: Pick<Config, 'reopenButton' | 'brand'>): ReopenSettings | null {
  const r = config.reopenButton;
  if (r === false) return null;
  const fallback: ReopenPosition = config.brand === 'sitoanorma' ? 'bottom-right' : 'bottom-left';
  if (r === 'bottom-left' || r === 'bottom-right') return { position: r, label: true };
  if (r && typeof r === 'object') {
    const position = r.position === 'bottom-left' || r.position === 'bottom-right' ? r.position : fallback;
    return { position, label: r.label !== false };
  }
  return { position: fallback, label: true };
}

/** Indirizzo del link del credito. */
export function creditHref(config: Pick<Config, 'creditUrl' | 'creditUtm'>): string {
  if (config.creditUrl) return config.creditUrl;
  return config.creditUtm === false ? CREDIT_URL_PLAIN : CREDIT_URL;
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
