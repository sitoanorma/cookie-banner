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
import { DEFAULT_DARK_SELECTOR, creditHref, isDevHost, pickCategories, reopenSettings, throttle } from './options.ts';
import CSS from './styles.css';

export const VERSION = '0.20.0';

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
  const debug = config.debug === true || isDevHost(location.hostname);
  const motion = () => !!w.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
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
  let leaving: (() => void) | null = null;
  let reopenForced: boolean | null = null;
  /** Il pulsante di riapertura serve (c'è una scelta, o il banner non viene mostrato); la visibilità dipende anche da reopenHidden. */
  let reopenWanted = false;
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
    const used = new Set<string>(services.map((s) => s.category));
    doc.querySelectorAll(BLOCKED_SELECTOR).forEach((el) => categoriesOf(el).forEach((c) => used.add(c)));
    const cats = pickCategories(config.categories, used);
    if (cats.length === 1 && debug) {
      console.warn('[sitoanorma] nessuna categoria da chiedere: né categories, né servizi, né elementi data-legal-category. Il banner non viene mostrato.');
    }
    return cats;
  };
  /** Solo cookie tecnici: niente da chiedere, quindi niente banner né pulsante di riapertura. */
  const nothingToAsk = () => !!ui && ui.categories.length < 2;

  // --- tema: 'class' segue un selettore sull'elemento radice (o sul body) ------------------------------------------------

  const darkSelector = config.darkSelector || DEFAULT_DARK_SELECTOR;
  const classTheme = (): 'light' | 'dark' => {
    try {
      return doc.documentElement.matches(darkSelector) || !!doc.body?.matches(darkSelector) ? 'dark' : 'light';
    } catch {
      console.warn(`[sitoanorma] darkSelector non valido: ${darkSelector}`);
      return 'light';
    }
  };
  const applyTheme = () => {
    if (!ui) return;
    const next = classTheme();
    if (next === ui.theme) return;
    ui.theme = next;
    for (const el of [banner, prefs, reopen, ...Array.from(doc.querySelectorAll('.lc-ph'))]) if (el?.hasAttribute('data-lc-theme')) el.setAttribute('data-lc-theme', next);
  };

  // --- pulsante di riapertura ----------------------------------------------------------------------------------------------

  const updateReopen = () => {
    if (!reopen) return;
    reopen.hidden = !reopenWanted;
    let hide = reopenForced;
    if (hide === null && config.reopenHidden) {
      try {
        hide = !!config.reopenHidden();
      } catch (e) {
        console.error('[sitoanorma] reopenHidden', e);
        hide = false;
      }
    }
    if (hide) reopen.setAttribute('data-lc-hidden', '');
    else reopen.removeAttribute('data-lc-hidden');
  };
  const showReopen = (v: boolean) => {
    reopenWanted = v;
    updateReopen();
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
    leaving?.();
    banner.hidden = false;
    showReopen(false);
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
    const b = banner;
    // Uscita animata solo per il banner disegnato e visibile, se il visitatore non ha chiesto meno movimento: prima
    // l'animazione (banner inerte), poi hidden. Se animationend non arriva, hidden arriva comunque allo scadere del tempo.
    if (b && !leaving) {
      if (b.classList.contains('lc-banner') && isShown(b) && motion()) {
        b.setAttribute('data-lc-leaving', '');
        b.setAttribute('inert', '');
        const finish = (hide: boolean) => {
          clearTimeout(timer);
          b.removeEventListener('animationend', onEnd);
          b.removeAttribute('data-lc-leaving');
          b.removeAttribute('inert');
          leaving = null;
          if (hide) b.hidden = true;
        };
        const onEnd = (e: Event) => e.target === b && finish(true);
        b.addEventListener('animationend', onEnd);
        const ms = parseFloat(getComputedStyle(b).animationDuration) * 1000;
        const timer = setTimeout(() => finish(true), (Number.isFinite(ms) ? ms : 0) + 100);
        leaving = () => finish(false);
      } else b.hidden = true;
    }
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
      if (!sent) fetch(target, { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true, credentials: 'omit' }).catch((e) => console.error('[sitoanorma] registro non raggiungibile', e));
    } catch (e) {
      console.error('[sitoanorma] registro', e);
    }
  };

  const emitConsent = (st: ConsentState) => {
    doc.dispatchEvent(new CustomEvent('legal:consent', { detail: st }));
    try {
      config.onConsent?.(st);
    } catch (e) {
      console.error(e);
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
    showReopen(true);
    if (gcm) consentUpdate(w, next.categories);
    blocker?.scan();
    if (status) {
      status.textContent = '';
      setTimeout(() => status && (status.textContent = t.saved), 50);
    }
    sendRecord(next);
    emitConsent(next);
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
    if (!policy) console.warn('[sitoanorma] manca policyVersion: senza versione la scelta non viene richiesta quando cambia la cookie policy.');
    if (!config.cookiePolicyUrl && config.render !== 'never') console.warn('[sitoanorma] manca cookiePolicyUrl: il primo livello deve avere il link alla cookie policy.');
    if (!doc.querySelector('meta[name="legal-standard"]')) doc.head.append(h('meta', { name: 'legal-standard', content: STANDARD_VERSION }));

    const theme = config.theme ?? 'auto';
    ui = {
      t,
      categories: shownCategories(),
      services,
      cookiePolicyUrl: config.cookiePolicyUrl,
      privacyPolicyUrl: config.privacyPolicyUrl,
      credit: config.credit !== false,
      creditHref: creditHref(config),
      brand: config.brand ?? 'none',
      brandName: config.brandName !== false,
      look: config.look === 'neutral' ? 'neutral' : 'sitoanorma',
      theme: theme === 'class' ? classTheme() : theme,
      maxAgeMonths,
    };

    // In testa all'<head>: a parità di specificità vincono le regole del sito, che arrivano dopo.
    if (config.injectCss !== false && !doc.querySelector('style[data-legal-consent]')) {
      const style = h('style', { 'data-legal-consent': '' }, [CSS]);
      const nonce = config.nonce ?? scriptNonce;
      if (nonce) style.nonce = nonce;
      doc.head.prepend(style);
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
    const ro = reopenSettings(config);
    if (ro && draw && !nothingToAsk()) {
      reopen = renderReopen(ui, ro.position, ro.label);
      doc.body.prepend(reopen);
      if (config.reopenHidden) {
        const check = throttle(updateReopen, 150);
        w.addEventListener('scroll', check, { passive: true });
        w.addEventListener('resize', check, { passive: true });
      }
    }
    if (theme === 'class' && typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(applyTheme);
      mo.observe(doc.documentElement, { attributes: true });
      if (doc.body) mo.observe(doc.body, { attributes: true });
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

    if (state || nothingToAsk()) {
      if (banner) banner.hidden = true;
      showReopen(!!state);
    } else showBanner();

    const loaded = state;
    if (loaded && config.emitOnLoad) emitConsent({ ...loaded, categories: { ...loaded.categories } });
    // legal:ready sempre, anche senza scelta (detail null), dopo gli script sincroni che registrano gli ascoltatori.
    queueMicrotask(() => doc.dispatchEvent(new CustomEvent('legal:ready', { detail: api.get() })));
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
    setReopenHidden: (hidden) => {
      reopenForced = hidden;
      updateReopen();
    },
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
