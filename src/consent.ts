/** Il banner: stato, comandi data-legal-action, preferenze, blocco, API window.legalConsent ed evento legal:consent. */
import type { Categories, Category, Config, ConsentRecord, ConsentState, LegalConsentApi, Service, Texts } from './types.ts';
import {
  CATEGORIES,
  COOKIE_NAME,
  STANDARD_VERSION,
  STORAGE_KEY,
  cookieDomains,
  cookieString,
  createState,
  expiredCookieString,
  isCategory,
  isStillValid,
  matchCookieNames,
  newest,
  normalizeCategories,
  parseState,
  readCookie,
  revoked,
} from './state.ts';
import { DECLARATION_SELECTOR, buildDeclaration, declarationJson, parseDeclaration } from './declaration.ts';
import { getTexts, pickLang } from './i18n/index.ts';
import { consentDefault, consentUpdate } from './gcm.ts';
import { BLOCKED_SELECTOR, Blocker, categoriesOf } from './blocker.ts';
import { focusables, h, isShown } from './dom.ts';
import { renderBanner, renderPlaceholder, renderPrefs, renderReopen, renderStatus, type UiContext } from './ui.ts';
import CSS from './styles.css';

export const VERSION = '0.18.5';

declare global {
  interface Window {
    legalConsent?: LegalConsentApi & { __lc?: true };
    legalConsentConfig?: Config | false;
    /** Alias di legalConsentConfig, letto solo se quello manca. */
    sitoanormaCookieConfig?: Config | false;
  }
}

const NONE: Partial<Categories> = {};

/** Avvia il banner. Una sola volta per pagina: le chiamate successive restituiscono la stessa API. */
export function init(config: Config = {}, scriptNonce?: string): LegalConsentApi {
  const w = window;
  const doc = document;
  if (w.legalConsent && w.legalConsent.__lc) return w.legalConsent;

  const lang = pickLang(config.lang, doc.documentElement.lang);
  const t: Texts = getTexts(lang, config.texts);
  const maxAgeMonths = config.maxAgeMonths && config.maxAgeMonths > 0 ? config.maxAgeMonths : 6;
  // TODO(LEGAL-REVIEW): rinnovo dopo 6 mesi (Linee guida cookie del Garante, 10 giugno 2021: la scelta non va riproposta prima di 6 mesi salvo
  // cambi delle condizioni). maxAgeMonths è configurabile: valori diversi da 6 vanno giustificati dal titolare.
  const reloadOnRevoke = config.reloadOnRevoke !== false;
  const gcm = config.googleConsentMode ? (config.googleConsentMode === true ? {} : config.googleConsentMode) : null;

  // La dichiarazione può già essere nell'head: leggerla subito dà la versione della policy anche prima del DOM.
  const pageDeclaration = () => parseDeclaration(doc.querySelector(DECLARATION_SELECTOR)?.textContent);
  let policy = config.policyVersion ?? pageDeclaration()?.updated ?? '';

  const readStored = (): ConsentState | null => {
    let ls: string | null = null;
    try {
      ls = w.localStorage.getItem(STORAGE_KEY);
    } catch {
      /* storage non disponibile */
    }
    return newest(parseState(ls), parseState(readCookie(doc.cookie, COOKIE_NAME)));
  };
  const valid = (s: ConsentState | null) => (s && isStillValid(s, { policy, maxAgeMonths }) ? s : null);

  let state = valid(readStored());
  if (gcm) {
    consentDefault(w, gcm);
    if (state) consentUpdate(w, state.categories);
  }

  // Elementi dell'interfaccia (disegnati o trovati nella pagina) e contesto.
  let banner: HTMLElement | null = null;
  let prefs: HTMLElement | null = null;
  let reopen: HTMLElement | null = null;
  let status: HTMLElement | null = null;
  let services: Service[] = [];
  let ui: UiContext | null = null;
  let blocker: Blocker | null = null;
  let opener: HTMLElement | null = null;
  let bannerOpener: Element | null = null;
  let prefsOpen = false;
  let resize: ResizeObserver | null = null;
  const scrollPadding = doc.documentElement.style.scrollPaddingBottom;

  const granted = (cats: string[]) => !!state && cats.every((c) => isCategory(c) && state!.categories[c]);

  const persist = (s: ConsentState | null) => {
    const domain = config.cookieDomain;
    try {
      if (s) w.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      else w.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage non disponibile: resta il cookie */
    }
    doc.cookie = s ? cookieString(s, { secure: location.protocol === 'https:', domain, maxAgeMonths }) : expiredCookieString(COOKIE_NAME, domain);
  };

  /** Cancella i cookie di prima parte dichiarati per le categorie indicate (quelli di terze parti non sono raggiungibili). */
  const clearCookies = (cats: Category[]) => {
    const patterns = services.filter((s) => cats.includes(s.category)).flatMap((s) => (s.cookies ?? []).map((c) => c.name));
    if (!patterns.length) return;
    for (const name of matchCookieNames(doc.cookie, patterns)) for (const d of cookieDomains(location.hostname)) doc.cookie = expiredCookieString(name, d);
  };

  const shownCategories = (): Category[] => {
    if (config.categories) return CATEGORIES.filter((c) => c === 'necessary' || config.categories!.includes(c));
    const used = new Set<string>(services.map((s) => s.category));
    doc.querySelectorAll(BLOCKED_SELECTOR).forEach((el) => categoriesOf(el).forEach((c) => used.add(c)));
    const cats = CATEGORIES.filter((c) => c !== 'necessary' && used.has(c));
    return ['necessary', ...(cats.length ? cats : CATEGORIES.filter((c) => c !== 'necessary'))];
  };

  const allOf = (v: boolean): Partial<Categories> => {
    const o: Partial<Categories> = {};
    for (const c of ui ? ui.categories : CATEGORIES) o[c] = v;
    return o;
  };

  // --- banner e preferenze ---------------------------------------------------------------------------------------

  const setPadding = () => {
    if (banner && isShown(banner)) doc.documentElement.style.scrollPaddingBottom = `${banner.getBoundingClientRect().height + 16}px`;
  };

  const showBanner = () => {
    if (!banner) return;
    banner.hidden = false;
    if (reopen) reopen.hidden = true;
    // WCAG 2.4.11: il banner fisso non deve coprire l'elemento con il focus; lo spazio in fondo fa scorrere la pagina sopra.
    if (typeof ResizeObserver !== 'undefined' && !resize) {
      resize = new ResizeObserver(setPadding);
      resize.observe(banner);
    }
    setPadding();
    if (config.autoFocus !== false && !banner.contains(doc.activeElement)) {
      bannerOpener = doc.activeElement;
      if (!banner.hasAttribute('tabindex')) banner.setAttribute('tabindex', '-1');
      banner.focus({ preventScroll: true });
    }
  };

  const hideBanner = () => {
    if (banner) banner.hidden = true;
    resize?.disconnect();
    resize = null;
    doc.documentElement.style.scrollPaddingBottom = scrollPadding;
  };

  const boxes = (): HTMLInputElement[] => {
    const root = prefs ?? banner;
    return root ? Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"][data-legal-category]')) : [];
  };

  const syncBoxes = () => {
    for (const b of boxes()) {
      const c = b.getAttribute('data-legal-category');
      if (c === 'necessary') {
        b.checked = true;
        b.disabled = true;
      } else b.checked = !!state && isCategory(c) && state.categories[c];
    }
  };

  const trap = (e: KeyboardEvent) => {
    if (!prefsOpen || !prefs) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closePrefs();
    } else if (e.key === 'Tab' && !(prefs instanceof HTMLDialogElement)) {
      const f = focusables(prefs);
      if (!f.length) return;
      const first = f[0]!;
      const last = f[f.length - 1]!;
      if (e.shiftKey && (doc.activeElement === first || !prefs.contains(doc.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && doc.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const openPrefs = (from?: Element | null) => {
    if (!prefs) {
      showBanner();
      return;
    }
    syncBoxes();
    if (!prefsOpen) opener = from instanceof HTMLElement ? from : (doc.activeElement as HTMLElement | null);
    prefsOpen = true;
    if (prefs instanceof HTMLDialogElement) {
      if (!prefs.open) prefs.showModal();
    } else prefs.hidden = false;
    const target = prefs.querySelector<HTMLElement>('[data-lc-focus]') ?? focusables(prefs)[0];
    target?.focus();
  };

  const afterPrefsClosed = (restoreFocus: boolean) => {
    if (!prefsOpen) return;
    prefsOpen = false;
    if (!(prefs instanceof HTMLDialogElement) && prefs) prefs.hidden = true;
    if (!restoreFocus) return;
    if (isShown(opener)) opener.focus();
    else if (banner && isShown(banner)) banner.focus();
    opener = null;
  };

  const closePrefs = (restoreFocus = true) => {
    if (!prefs) return;
    if (!prefsOpen) {
      if (prefs instanceof HTMLDialogElement && prefs.open) prefs.close();
      return;
    }
    if (prefs instanceof HTMLDialogElement) {
      afterPrefsClosed(restoreFocus);
      if (prefs.open) prefs.close();
    } else afterPrefsClosed(restoreFocus);
  };

  // --- registro della prova del consenso (opzione record): mai bloccante, gli errori finiscono solo in console ---------

  const sendRecord = (st: ConsentState) => {
    const target = config.record;
    if (!target || target === 'none') return;
    const rec: ConsentRecord = { id: st.id, at: st.at, policy: st.policy, v: st.v, categories: { ...st.categories }, userAgent: navigator.userAgent, url: location.origin + location.pathname };
    try {
      if (typeof target === 'function') {
        target(rec);
        return;
      }
      const body = JSON.stringify(rec);
      // Blob application/json: sendBeacon lo invia come POST; se il browser lo rifiuta (limite di coda), fetch keepalive.
      let sent = false;
      try {
        sent = typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(target, new Blob([body], { type: 'application/json' }));
      } catch {
        // Alcuni browser rifiutano un Blob JSON verso un'altra origine: si passa a fetch.
      }
      if (!sent) fetch(target, { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true, credentials: 'omit' }).catch((e) => console.error('[sitoanorma-cookie] registro non raggiungibile', e));
    } catch (e) {
      console.error('[sitoanorma-cookie] registro', e);
    }
  };

  // --- scelta ----------------------------------------------------------------------------------------------------

  const choose = (cats: Partial<Categories>, keepFocus = false): ConsentState => {
    const prev = state;
    const next = createState(cats, policy);
    state = next;
    persist(next);
    const lost = revoked(prev?.categories, next.categories);
    clearCookies(CATEGORIES.filter((c) => !next.categories[c]));
    const restore = keepFocus ? null : (opener ?? bannerOpener);
    closePrefs(false);
    hideBanner();
    if (reopen) reopen.hidden = false;
    if (gcm) consentUpdate(w, next.categories);
    blocker?.scan();
    if (status) {
      status.textContent = '';
      setTimeout(() => status && (status.textContent = t.saved), 50);
    }
    doc.dispatchEvent(new CustomEvent('legal:consent', { detail: next }));
    sendRecord(next);
    try {
      config.onConsent?.(next);
    } catch (e) {
      console.error(e);
    }
    // Focus: torna a chi ha aperto (pulsante reopen, segnaposto…); altrimenti resta all'inizio della pagina, dov'era il banner.
    if (restore instanceof HTMLElement && restore !== doc.body && isShown(restore)) restore.focus();
    opener = null;
    bannerOpener = null;
    // TODO(LEGAL-REVIEW): revoca. Gli script già eseguiti non si possono fermare: la pagina si ricarica (predefinito) e i
    // cookie di prima parte dichiarati vengono cancellati; quelli di terze parti restano finché scadono.
    if (lost.length && reloadOnRevoke) setTimeout(() => location.reload(), 0);
    return next;
  };

  // --- comandi data-legal-action (delegati: valgono anche per il markup del sito) ---------------------------------------

  const onClick = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.('[data-legal-action],[data-lc-dismiss]');
    if (!el) return;
    if (el.hasAttribute('data-lc-dismiss')) {
      e.preventDefault();
      closePrefs();
      return;
    }
    const action = el.getAttribute('data-legal-action');
    if (!action) return;
    e.preventDefault();
    switch (action) {
      case 'accept': {
        const only = categoriesOf(el).filter(isCategory);
        if (only.length) {
          // Estensione: accept + data-legal-category = accetta solo quelle categorie (segnaposto degli embed).
          // TODO(LEGAL-REVIEW): consenso dato dal segnaposto (un clic su «Accetta …» accanto al contenuto) valido per tutta la
          // categoria e per tutto il sito, non solo per quell'embed.
          const cur: Partial<Categories> = state ? { ...state.categories } : {};
          for (const c of only) cur[c] = true;
          choose(cur, !!el.closest('.lc-ph'));
        } else choose(allOf(true));
        break;
      }
      case 'reject':
      case 'close':
        choose(NONE);
        break;
      case 'save': {
        const cur: Partial<Categories> = {};
        for (const b of boxes()) {
          const c = b.getAttribute('data-legal-category');
          if (isCategory(c)) cur[c] = b.checked;
        }
        choose(cur);
        break;
      }
      case 'settings':
      case 'reopen':
        openPrefs(el);
        break;
    }
  };

  // --- avvio sul DOM -----------------------------------------------------------------------------------------------------

  const setup = () => {
    const existing = pageDeclaration();
    services = config.services ? buildDeclaration(config.services).services : (existing?.services ?? []);
    if (config.services && !existing) {
      const updated = config.policyVersion;
      doc.head.append(h('script', { type: 'application/json', 'data-legal': 'cookie-declaration' }, [declarationJson(buildDeclaration(config.services, updated))]));
    }
    if (!config.policyVersion && existing?.updated && existing.updated !== policy) {
      policy = existing.updated;
      state = valid(readStored());
    }
    if (!policy) console.warn('[sitoanorma-cookie] manca policyVersion: senza versione la scelta non viene richiesta quando cambia la cookie policy.');
    if (!config.cookiePolicyUrl && config.render !== 'never') console.warn('[sitoanorma-cookie] manca cookiePolicyUrl: il primo livello deve avere il link alla cookie policy.');
    if (!doc.querySelector('meta[name="legal-standard"]')) doc.head.append(h('meta', { name: 'legal-standard', content: STANDARD_VERSION }));

    ui = {
      t,
      categories: shownCategories(),
      services,
      cookiePolicyUrl: config.cookiePolicyUrl,
      privacyPolicyUrl: config.privacyPolicyUrl,
      credit: config.credit !== false,
      brand: config.brand ?? 'none',
      theme: config.theme ?? 'auto',
      maxAgeMonths,
    };

    if (config.injectCss !== false && !doc.querySelector('style[data-legal-consent]')) {
      const style = h('style', { 'data-legal-consent': '' }, [CSS]);
      const nonce = config.nonce ?? scriptNonce;
      if (nonce) style.nonce = nonce;
      doc.head.append(style);
    }

    banner = doc.querySelector<HTMLElement>('[data-legal="cookie-banner"]');
    prefs = doc.querySelector<HTMLElement>('[data-legal="cookie-preferences"]');
    const draw = config.render !== 'never';
    if (!banner && draw) {
      banner = renderBanner(ui);
      doc.body.prepend(banner);
    }
    if (!prefs && draw) {
      prefs = renderPrefs(ui);
      doc.body.append(prefs);
    }
    // "close" arriva in ritardo: se nel frattempo il dialog è stato riaperto, va ignorato.
    if (prefs instanceof HTMLDialogElement) prefs.addEventListener('close', () => !(prefs as HTMLDialogElement).open && afterPrefsClosed(true));
    if (config.reopenButton !== false && draw) {
      reopen = renderReopen(ui, config.reopenButton ?? (config.brand === 'sitoanorma' ? 'bottom-right' : 'bottom-left'));
      doc.body.prepend(reopen);
    }
    status = renderStatus();
    doc.body.append(status);

    doc.addEventListener('click', onClick);
    doc.addEventListener('keydown', trap);

    const name = (el: Element) => {
      const id = el.getAttribute('data-legal-service');
      return services.find((s) => s.id === id)?.name ?? (id ? id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) : el.getAttribute('title') || 'terze parti');
    };
    blocker = new Blocker(doc, granted, (iframe, cats) => {
      if (!iframe.title) iframe.title = name(iframe);
      return renderPlaceholder(ui!, iframe, cats, name(iframe));
    });
    blocker.scan();
    blocker.observe();

    if (state) {
      hideBanner();
      if (reopen) reopen.hidden = false;
    } else showBanner();
  };

  const api: LegalConsentApi & { __lc: true } = {
    __lc: true,
    version: VERSION,
    get: () => (state ? { ...state, categories: { ...state.categories } } : null),
    set: (cats) => choose({ ...(state ? state.categories : {}), ...normalizePartial(cats) }),
    reset: () => {
      const prev = state;
      state = null;
      persist(null);
      if (prev) clearCookies(CATEGORIES.filter((c) => c !== 'necessary'));
      if (prev && revoked(prev.categories, normalizeCategories({})).length && reloadOnRevoke) {
        location.reload();
        return;
      }
      if (gcm) consentUpdate(w, normalizeCategories({}));
      blocker?.scan();
      showBanner();
    },
    open: () => openPrefs(doc.activeElement),
    has: (c) => !!state && !!state.categories[c],
  };
  w.legalConsent = api;

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
  return api;
}

function normalizePartial(c: Partial<Categories>): Partial<Categories> {
  const o: Partial<Categories> = {};
  for (const k of CATEGORIES) if (c && typeof c[k] === 'boolean') o[k] = c[k];
  return o;
}
