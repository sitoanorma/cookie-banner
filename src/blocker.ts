/**
 * Blocco degli script e degli embed marcati con data-legal-category.
 *
 * Il blocco vero lo fa il markup: un <script type="text/plain"> non viene mai eseguito e un <iframe> senza src non carica
 * niente. Questo modulo li attiva solo dopo il consenso alla loro categoria (tutte, se l'attributo ne elenca più d'una).
 */

import { LateEvents } from './late.ts';

export const BLOCKED_SELECTOR =
  'script[type="text/plain"][data-legal-category],iframe[data-legal-category],[data-legal-src][data-legal-category]:not(script):not(iframe):not(button):not(input)';
const ACTIVE = 'data-legal-activated';
/** Iframe nascosto da qui: anche in una copia della pagina si sa che va mostrato di nuovo. */
const HIDDEN = 'data-lc-blocked';

export const categoriesOf = (el: Element): string[] => (el.getAttribute('data-legal-category') || '').split(/\s+/).filter(Boolean);

export type Granted = (categories: string[]) => boolean;
export type PlaceholderFactory = (iframe: HTMLIFrameElement, categories: string[]) => HTMLElement;

/**
 * Solo indirizzi http(s), oppure relativi a una pagina aperta in altro modo (file:, app). `javascript:`, `data:` e `blob:`
 * su un iframe eseguirebbero codice, i primi con i permessi della pagina (SPEC, sezione 21).
 */
function safeSrc(el: Element, src: string): boolean {
  try {
    const { protocol } = new URL(src, el.baseURI);
    return /^https?:$/.test(protocol) || (!/^(javascript|data|blob|vbscript):$/.test(protocol) && protocol === new URL(el.baseURI).protocol);
  } catch {
    return false;
  }
}

const SKIP = ['type', 'src', 'data-legal-src', 'data-legal-type', ACTIVE];

interface TrustedPolicy {
  createScript(s: string): string;
  createScriptURL(s: string): string;
}
let policy: TrustedPolicy | null | undefined;

/**
 * Con la CSP `require-trusted-types-for 'script'` il browser accetta codice e indirizzi degli script solo da una policy:
 * il sito la autorizza con `trusted-types sitoanorma`. Senza Trusted Types il valore resta una stringa.
 */
function trusted(value: string, method: keyof TrustedPolicy): string {
  if (policy === undefined) {
    policy = null;
    const tt = (globalThis as { trustedTypes?: { createPolicy(name: string, rules: Record<string, (s: string) => string>): TrustedPolicy } }).trustedTypes;
    try {
      if (tt) policy = tt.createPolicy('sitoanorma', { createScript: (s) => s, createScriptURL: (s) => s });
    } catch {
      /* policy non autorizzata dalla CSP: vale solo se il sito richiede i Trusted Types, e l'errore arriva dallo script */
    }
  }
  return policy ? policy[method](value) : value;
}

/** Ricrea lo script con il tipo vero; per gli script esterni aspetta load/error, così l'ordine del documento resta. */
function runScript(old: HTMLScriptElement, late: LateEvents): Promise<void> {
  return new Promise((resolve) => {
    if (!old.isConnected) return resolve();
    const s = old.ownerDocument.createElement('script');
    for (const a of Array.from(old.attributes)) {
      if (SKIP.includes(a.name)) continue;
      try {
        // Copia del nodo: setAttribute rifiuta nomi che il parser HTML accetta (es. "@click").
        s.setAttributeNode(a.cloneNode() as Attr);
      } catch {
        /* attributo che il browser non accetta (es. onload con Trusted Types): lo script parte senza */
      }
    }
    const type = old.getAttribute('data-legal-type');
    if (type) s.type = type;
    if (old.nonce) s.nonce = old.nonce;
    s.setAttribute(ACTIVE, '');
    const src = old.getAttribute('data-legal-src') || old.getAttribute('src');
    let wait = false;
    if (src) {
      wait = !old.hasAttribute('async');
      s.async = !wait;
      let done = false;
      const fin = () => {
        if (!done) {
          done = true;
          late.ready();
          resolve();
        }
      };
      s.src = trusted(src, 'createScriptURL');
      late.begin(s);
      for (const type of ['load', 'error'])
        s.addEventListener(type, () => {
          fin();
          late.end();
        }, { once: true });
      setTimeout(fin, 5000);
    } else {
      s.text = trusted(old.text, 'createScript');
      late.begin(s);
    }
    try {
      old.replaceWith(s);
    } finally {
      if (!src) {
        late.ready();
        late.end();
      }
    }
    if (!wait) resolve();
  });
}

export class Blocker {
  private queue: Promise<void> = Promise.resolve();
  private placeholders = new Map<Element, HTMLElement>();
  private observer: MutationObserver | null = null;
  private refused = new WeakSet<Element>();

  private late: LateEvents;
  private doc: Document;
  private granted: Granted;
  private placeholder: PlaceholderFactory;

  constructor(doc: Document, granted: Granted, placeholder: PlaceholderFactory) {
    this.doc = doc;
    this.late = new LateEvents(doc);
    this.granted = granted;
    this.placeholder = placeholder;
  }

  /** Attiva quello che ora è consentito e mette i segnaposto sugli iframe ancora bloccati. */
  scan(root: ParentNode = this.doc): void {
    const list: Element[] = [];
    if (root instanceof Element && root.matches(BLOCKED_SELECTOR)) list.push(root);
    list.push(...Array.from(root.querySelectorAll(BLOCKED_SELECTOR)));
    for (const el of list) this.process(el);
  }

  /** Osserva gli elementi aggiunti dopo (pagine dinamiche). */
  observe(after?: () => void): void {
    if (this.observer || typeof MutationObserver === 'undefined') return;
    this.observer = new MutationObserver((records) => {
      let removed = false;
      for (const r of records) {
        removed ||= r.removedNodes.length > 0;
        for (const n of Array.from(r.addedNodes)) if (n.nodeType === 1 && n.isConnected) this.scan(n as Element);
      }
      if (removed) this.sweep();
      after?.();
    });
    this.observer.observe(this.doc.documentElement, { childList: true, subtree: true });
  }

  /** Toglie i segnaposto degli iframe che la pagina ha rimosso. */
  private sweep(): void {
    for (const [el, ph] of this.placeholders) {
      if (el.isConnected) continue;
      ph.remove();
      this.placeholders.delete(el);
    }
  }

  /** Toglie i segnaposto copiati insieme alla pagina (cache di Turbo) che non appartengono a nessun iframe seguito. */
  dropCopies(): void {
    const own = new Set(this.placeholders.values());
    this.doc.querySelectorAll('.lc-ph[data-legal-placeholder]').forEach((el) => !own.has(el as HTMLElement) && el.remove());
  }

  private process(el: Element): void {
    const cats = categoriesOf(el);
    const src = el.getAttribute('data-legal-src') || (el.tagName === 'SCRIPT' && el.getAttribute('src'));
    const safe = !src || safeSrc(el, src);
    if (!safe && !this.refused.has(el)) {
      this.refused.add(el);
      console.error('[sitoanorma] data-legal-src ammette solo indirizzi http, https o relativi: elemento lasciato bloccato.', el);
    }
    const ok = safe && cats.length > 0 && this.granted(cats);
    if (el.tagName === 'SCRIPT') {
      if (ok && !el.hasAttribute(ACTIVE)) {
        el.setAttribute(ACTIVE, '');
        this.queue = this.queue
          .then(() => {
            // Il consenso può essere stato tolto mentre lo script era in coda.
            if (this.granted(cats)) return runScript(el as HTMLScriptElement, this.late);
            el.removeAttribute(ACTIVE);
          })
          // Uno script che non parte non deve fermare quelli dopo.
          .catch((e) => console.error('[sitoanorma] script non avviato. Con i Trusted Types serve la policy "sitoanorma" nella CSP.', e));
      }
      return;
    }
    if (ok) {
      if (!el.hasAttribute(ACTIVE)) this.activate(el);
    } else if (el.hasAttribute(ACTIVE)) {
      this.deactivate(el);
    } else if (el.tagName === 'IFRAME') {
      this.block(el as HTMLIFrameElement, cats);
    }
  }

  private block(el: HTMLIFrameElement, cats: string[]): void {
    const old = this.placeholders.get(el);
    if (old) {
      // Iframe spostato dalla pagina: il segnaposto lo segue.
      if (old.parentNode !== el.parentNode) el.before(old);
      return;
    }
    if (el.getAttribute('src') && el.getAttribute('src') !== 'about:blank') {
      console.warn('[sitoanorma] iframe con src e data-legal-category: il caricamento è già partito, usa data-legal-src.', el);
    }
    const ph = this.placeholder(el, cats);
    el.setAttribute(HIDDEN, '');
    el.hidden = true;
    el.style.setProperty('display', 'none', 'important');
    el.before(ph);
    this.placeholders.set(el, ph);
  }

  private activate(el: Element): void {
    const src = el.getAttribute('data-legal-src');
    const ph = this.placeholders.get(el);
    const hadFocus = !!ph && ph.contains(this.doc.activeElement);
    el.setAttribute(ACTIVE, '');
    if (src) el.setAttribute('src', src);
    if (ph) {
      ph.remove();
      this.placeholders.delete(el);
    }
    if (el.hasAttribute(HIDDEN)) {
      el.removeAttribute(HIDDEN);
      (el as HTMLElement).hidden = false;
      (el as HTMLElement).style.removeProperty('display');
    }
    if (hadFocus) (el as HTMLElement).focus();
  }

  /** Revoca senza ricaricare la pagina: l'embed torna vuoto con il segnaposto (gli script già eseguiti non si possono fermare). */
  private deactivate(el: Element): void {
    el.removeAttribute(ACTIVE);
    if (el.tagName === 'IFRAME') {
      el.setAttribute('src', 'about:blank');
      this.block(el as HTMLIFrameElement, categoriesOf(el));
    } else if (el.hasAttribute('src')) {
      el.removeAttribute('src');
    }
  }
}
