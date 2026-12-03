/**
 * Blocco degli script e degli embed marcati con data-legal-category.
 *
 * Il blocco vero lo fa il markup: un <script type="text/plain"> non viene mai eseguito e un <iframe> senza src non carica
 * niente. Questo modulo li attiva solo dopo il consenso alla loro categoria (tutte, se l'attributo ne elenca più d'una).
 */

export const BLOCKED_SELECTOR =
  'script[type="text/plain"][data-legal-category],iframe[data-legal-category],[data-legal-src][data-legal-category]:not(script):not(iframe):not(button):not(input)';
const ACTIVE = 'data-legal-activated';

export const categoriesOf = (el: Element): string[] => (el.getAttribute('data-legal-category') || '').split(/\s+/).filter(Boolean);

export type Granted = (categories: string[]) => boolean;
export type PlaceholderFactory = (iframe: HTMLIFrameElement, categories: string[]) => HTMLElement;

/** Ricrea lo script con il tipo vero; per gli script esterni aspetta load/error, così l'ordine del documento resta. */
function runScript(old: HTMLScriptElement): Promise<void> {
  return new Promise((resolve) => {
    if (!old.isConnected) return resolve();
    const s = old.ownerDocument.createElement('script');
    for (const a of Array.from(old.attributes)) {
      if (a.name !== 'type' && a.name !== 'data-legal-src' && a.name !== 'data-legal-type' && a.name !== ACTIVE) s.setAttribute(a.name, a.value);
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
          resolve();
        }
      };
      s.addEventListener('load', fin);
      s.addEventListener('error', fin);
      setTimeout(fin, 5000);
      s.src = src;
    } else {
      s.text = old.text;
    }
    old.replaceWith(s);
    if (!wait) resolve();
  });
}

export class Blocker {
  private queue: Promise<void> = Promise.resolve();
  private placeholders = new Map<Element, HTMLElement>();
  private observer: MutationObserver | null = null;

  private doc: Document;
  private granted: Granted;
  private placeholder: PlaceholderFactory;

  constructor(doc: Document, granted: Granted, placeholder: PlaceholderFactory) {
    this.doc = doc;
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
  observe(): void {
    if (this.observer || typeof MutationObserver === 'undefined') return;
    this.observer = new MutationObserver((records) => {
      for (const r of records) for (const n of Array.from(r.addedNodes)) if (n.nodeType === 1) this.scan(n as Element);
    });
    this.observer.observe(this.doc.documentElement, { childList: true, subtree: true });
  }

  private process(el: Element): void {
    const cats = categoriesOf(el);
    const ok = cats.length > 0 && this.granted(cats);
    if (el.tagName === 'SCRIPT') {
      if (ok && !el.hasAttribute(ACTIVE)) {
        el.setAttribute(ACTIVE, '');
        this.queue = this.queue.then(() => runScript(el as HTMLScriptElement));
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
    if (this.placeholders.has(el)) return;
    if (el.getAttribute('src') && el.getAttribute('src') !== 'about:blank') {
      console.warn('[sitoanorma-cookie] iframe con src e data-legal-category: il caricamento è già partito, usa data-legal-src.', el);
    }
    const ph = this.placeholder(el, cats);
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
      (el as HTMLElement).hidden = false;
      (el as HTMLElement).style.removeProperty('display');
      if (hadFocus) (el as HTMLElement).focus();
    }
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
