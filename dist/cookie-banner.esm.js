/*! @sitoanorma/cookie-banner 0.23.0 | PolyForm Shield 1.0.0 https://polyformproject.org/licenses/shield/1.0.0 | https://sitoanorma.it | standard data-legal 0.1 */

// src/brand.ts
function branded(config = {}) {
  if (config.brand === "none") {
    console.warn("[sitoanorma] brand: 'none' non ha pi\xF9 effetto dalla 0.23.0: il logo resta. Per l'aspetto usa look: 'neutral' e le variabili --lc-*.");
  }
  return { ...config, brand: "sitoanorma" };
}

// src/state.ts
var STANDARD_VERSION = "0.1";
var STORAGE_KEY = "legal-consent";
var COOKIE_NAME = "legal_consent";
var CATEGORIES = ["necessary", "preferences", "analytics", "marketing"];
var isCategory = (c) => typeof c === "string" && CATEGORIES.includes(c);
function normalizeCategories(input) {
  const src = input && typeof input === "object" ? input : {};
  const out = {};
  for (const c of CATEGORIES) out[c] = c === "necessary" || src[c] === true;
  return out;
}
function parseState(raw) {
  if (!raw) return null;
  let o;
  try {
    o = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!o || typeof o !== "object") return null;
  const s = o;
  if (typeof s.at !== "string" || Number.isNaN(Date.parse(s.at))) return null;
  if (!s.categories || typeof s.categories !== "object") return null;
  return {
    v: typeof s.v === "string" ? s.v : STANDARD_VERSION,
    id: typeof s.id === "string" ? s.id : "",
    at: s.at,
    policy: typeof s.policy === "string" ? s.policy : "",
    categories: normalizeCategories(s.categories)
  };
}
function addMonths(d, months) {
  const r = new Date(d.getTime());
  const day = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + months);
  const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(day, last));
  return r;
}
function isStillValid(s, o) {
  if (s.policy !== o.policy) return false;
  const now = o.now ?? /* @__PURE__ */ new Date();
  if (Date.parse(s.at) > now.getTime() + 864e5) return false;
  return addMonths(new Date(s.at), o.maxAgeMonths).getTime() > now.getTime();
}
function randomId() {
  const b = new Uint8Array(8);
  const c = globalThis.crypto;
  if (c && c.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
function createState(categories, policy2, now = /* @__PURE__ */ new Date(), id = randomId()) {
  return { v: STANDARD_VERSION, id, at: now.toISOString().replace(/\.\d{3}Z$/, "Z"), policy: policy2, categories: normalizeCategories(categories) };
}
function newest(a, b) {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(b.at) > Date.parse(a.at) ? b : a;
}
function cookieString(s, o) {
  const now = o.now ?? /* @__PURE__ */ new Date();
  const exp = addMonths(now, o.maxAgeMonths);
  const maxAge = Math.round((exp.getTime() - now.getTime()) / 1e3);
  let c = `${COOKIE_NAME}=${encodeURIComponent(JSON.stringify(s))}; Path=/; Max-Age=${maxAge}; Expires=${exp.toUTCString()}; SameSite=Lax`;
  if (o.domain) c += `; Domain=${o.domain}`;
  if (o.secure) c += "; Secure";
  return c;
}
function expiredCookieString(name, domain) {
  return `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${domain ? `; Domain=${domain}` : ""}`;
}
function readCookie(cookieHeader, name) {
  for (const part of cookieHeader.split(";")) {
    const i = part.indexOf("=");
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
function matchNames(names, patterns) {
  const res = patterns.filter((p) => /[^*\s]/.test(p)).map((p) => new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, ".*") + "$"));
  return names.filter((n2) => res.some((r) => r.test(n2)));
}
function matchCookieNames(cookieHeader, patterns) {
  const names = cookieHeader.split(";").map((p) => p.split("=")[0].trim()).filter(Boolean);
  return matchNames(names, patterns).filter((n2) => n2 !== COOKIE_NAME);
}
function cookieDomains(host) {
  const out = [void 0];
  if (/^[\d.]+$/.test(host) || !host.includes(".")) return out;
  const parts = host.split(".");
  for (let i = 0; i < parts.length - 1; i++) out.push("." + parts.slice(i).join("."));
  return out;
}
function revoked(prev, next) {
  if (!prev) return [];
  return CATEGORIES.filter((c) => prev[c] && !next[c]);
}

// src/declaration.ts
var STORAGE_TYPES = ["cookie", "localStorage", "sessionStorage", "indexedDB"];
var isStorageType = (t) => typeof t === "string" && STORAGE_TYPES.includes(t);
var DECLARATION_SELECTOR = 'script[type="application/json"][data-legal="cookie-declaration"]';
function cleanServices(input) {
  if (!Array.isArray(input)) return [];
  const out = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const s = raw;
    if (typeof s.id !== "string" || typeof s.name !== "string" || !isCategory(s.category)) continue;
    const svc = { id: s.id, name: s.name, category: s.category };
    for (const k of ["provider", "purpose", "country", "transfer", "policy"]) if (typeof s[k] === "string") svc[k] = s[k];
    const storage = Array.isArray(s.storage) ? s.storage.filter((c) => !!c && c.type !== "cookie" && isStorageType(c.type)) : [];
    if (Array.isArray(s.cookies) || storage.length) {
      svc.cookies = [...Array.isArray(s.cookies) ? s.cookies : [], ...storage].filter((c) => !!c && typeof c === "object" && typeof c.name === "string").map((c) => ({
        name: c.name,
        duration: typeof c.duration === "string" ? c.duration : "",
        ...typeof c.purpose === "string" ? { purpose: c.purpose } : {},
        ...isStorageType(c.type) ? { type: c.type } : {}
      }));
    }
    out.push(svc);
  }
  return out;
}
function isDate(v) {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(v) ? Date.parse(v) : NaN;
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(v);
}
function buildDeclaration(services, updated) {
  const d = { v: STANDARD_VERSION, services: cleanServices(services) };
  if (updated && isDate(updated)) d.updated = updated;
  return d;
}
function parseDeclaration(json) {
  if (!json) return null;
  try {
    const o = JSON.parse(json);
    if (!o || typeof o !== "object") return null;
    return { v: typeof o.v === "string" ? o.v : STANDARD_VERSION, ...typeof o.updated === "string" ? { updated: o.updated } : {}, services: cleanServices(o.services) };
  } catch {
    return null;
  }
}
function byCategory(services) {
  const out = { necessary: [], preferences: [], analytics: [], marketing: [] };
  for (const s of services) out[s.category].push(s);
  return out;
}
function declarationJson(d) {
  return JSON.stringify(d, null, 2).replace(/</g, "\\u003c");
}

// src/i18n/it.ts
var it = {
  title: "Cookie e strumenti di terze parti",
  description: "Usiamo cookie tecnici, necessari al funzionamento del sito, e, solo con il tuo consenso, cookie e strumenti di terze parti per {purposes}. Puoi accettare tutto, rifiutare tutto o scegliere per categoria; chiudere con la X equivale a rifiutare. Puoi cambiare idea quando vuoi da \xABPreferenze cookie\xBB. Maggiori informazioni nella {cookiePolicy}.",
  cookiePolicyLink: "cookie policy",
  privacyLink: "Informativa privacy",
  accept: "Accetta tutto",
  reject: "Rifiuta tutto",
  settings: "Personalizza",
  save: "Salva le scelte",
  close: "Chiudi e rifiuta tutto",
  prefsTitle: "Preferenze cookie",
  prefsDescription: "Scegli quali categorie consentire. I cookie necessari sono sempre attivi perch\xE9 servono al funzionamento del sito. Le altre categorie restano spente finch\xE9 non le attivi. Puoi cambiare idea quando vuoi.",
  prefsClose: "Chiudi le preferenze",
  alwaysOn: "Sempre attivi",
  reopen: "Preferenze cookie",
  services: "Servizi e cookie",
  noServices: "Nessun servizio dichiarato in questa categoria.",
  provider: "Fornitore",
  purpose: "Finalit\xE0",
  country: "Sede",
  transfer: "Trasferimento dei dati",
  cookieName: "Cookie e storage",
  cookieType: "Tipo",
  serviceCount: "{n} servizi",
  serviceCountOne: "1 servizio",
  cookieDuration: "Durata",
  providerPolicy: "Informativa del fornitore",
  saved: "Scelte sui cookie salvate.",
  selfName: "Scelte sui cookie (questo sito)",
  selfPurpose: "Ricorda le tue scelte sui cookie, nel cookie legal_consent e nella memoria locale del browser.",
  months: "{n} mesi",
  newWindow: "(si apre in una nuova finestra)",
  placeholder: "Questo contenuto di {service} \xE8 bloccato: usa cookie della categoria \xAB{category}\xBB, che non hai accettato.",
  placeholderLabel: "Contenuto bloccato: {service}",
  placeholderAccept: "Accetta \xAB{category}\xBB e mostra il contenuto",
  and: "e",
  categories: {
    necessary: {
      label: "Necessari",
      description: "Servono al funzionamento del sito e a ricordare le tue scelte sui cookie. Non richiedono consenso."
    },
    preferences: {
      label: "Funzionalit\xE0",
      description: "Ricordano preferenze e attivano funzioni aggiuntive, come mappe o chat di terze parti."
    },
    analytics: {
      label: "Statistiche",
      description: "Misurano in forma aggregata come viene usato il sito, con strumenti di terze parti."
    },
    marketing: {
      label: "Marketing",
      description: "Profilano le visite per mostrare pubblicit\xE0 o contenuti di terze parti, come video incorporati e pixel pubblicitari."
    }
  },
  purposes: {
    necessary: "",
    preferences: "funzionalit\xE0 aggiuntive",
    analytics: "statistiche",
    marketing: "marketing (video incorporati, pixel pubblicitari)"
  },
  storageTypes: { cookie: "Cookie", localStorage: "localStorage", sessionStorage: "sessionStorage", indexedDB: "IndexedDB" }
};

// src/i18n/en.ts
var en = {
  title: "Cookies and third-party tools",
  description: "We use technical cookies that the site needs to work and, only with your consent, third-party cookies and tools for {purposes}. You can accept all, reject all or choose by category; closing with the X means rejecting. You can change your mind at any time from \u201CCookie preferences\u201D. More information in the {cookiePolicy}.",
  cookiePolicyLink: "cookie policy",
  privacyLink: "Privacy notice",
  accept: "Accept all",
  reject: "Reject all",
  settings: "Customise",
  save: "Save choices",
  close: "Close and reject all",
  prefsTitle: "Cookie preferences",
  prefsDescription: "Choose which categories to allow. Necessary cookies are always on because the site needs them. The other categories stay off until you turn them on. You can change your mind at any time.",
  prefsClose: "Close preferences",
  alwaysOn: "Always on",
  reopen: "Cookie preferences",
  services: "Services and cookies",
  noServices: "No service declared in this category.",
  provider: "Provider",
  purpose: "Purpose",
  country: "Based in",
  transfer: "Data transfer",
  cookieName: "Cookie and storage",
  cookieType: "Type",
  serviceCount: "{n} services",
  serviceCountOne: "1 service",
  cookieDuration: "Duration",
  providerPolicy: "Provider privacy policy",
  saved: "Cookie choices saved.",
  selfName: "Cookie choices (this site)",
  selfPurpose: "Remembers your cookie choices, in the legal_consent cookie and in the browser local storage.",
  months: "{n} months",
  newWindow: "(opens in a new window)",
  placeholder: "This {service} content is blocked: it uses \u201C{category}\u201D cookies, which you have not accepted.",
  placeholderLabel: "Blocked content: {service}",
  placeholderAccept: "Accept \u201C{category}\u201D and show the content",
  and: "and",
  categories: {
    necessary: { label: "Necessary", description: "Needed for the site to work and to remember your cookie choices. No consent required." },
    preferences: { label: "Functionality", description: "Remember preferences and enable extra features, such as third-party maps or chat." },
    analytics: { label: "Statistics", description: "Measure in aggregate how the site is used, with third-party tools." },
    marketing: { label: "Marketing", description: "Profile visits to show advertising or third-party content, such as embedded videos and ad pixels." }
  },
  purposes: { necessary: "", preferences: "extra features", analytics: "statistics", marketing: "marketing (embedded videos, ad pixels)" },
  storageTypes: { cookie: "Cookie", localStorage: "localStorage", sessionStorage: "sessionStorage", indexedDB: "IndexedDB" }
};

// src/i18n/index.ts
var DICTIONARIES = { it, en };
function pickLang(lang, docLang) {
  const l = (lang || docLang || "it").toLowerCase().split("-")[0];
  return DICTIONARIES[l] ? l : "it";
}
function getTexts(lang, overrides = {}) {
  const base = DICTIONARIES[lang] ?? it;
  const { categories, purposes, storageTypes, ...rest } = overrides ?? {};
  const cats = { ...base.categories };
  for (const k of Object.keys(categories ?? {})) cats[k] = { ...base.categories[k], ...categories[k] };
  return { ...base, ...rest, categories: cats, purposes: { ...base.purposes, ...purposes }, storageTypes: { ...base.storageTypes, ...storageTypes } };
}
function format(s, vars) {
  return s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m);
}
function joinList(items, and) {
  if (items.length < 2) return items.join("");
  return items.slice(0, -1).join(", ") + ` ${and} ` + items[items.length - 1];
}

// src/gcm.ts
function signals(c) {
  const g = (b) => b ? "granted" : "denied";
  return {
    ad_storage: g(c.marketing),
    ad_user_data: g(c.marketing),
    ad_personalization: g(c.marketing),
    analytics_storage: g(c.analytics),
    functionality_storage: g(c.preferences),
    personalization_storage: g(c.preferences),
    security_storage: "granted"
  };
}
function gtag(w) {
  if (typeof w.gtag === "function") return w.gtag;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function() {
    w.dataLayer.push(arguments);
  };
  return w.gtag;
}
function hasConsentDefault(dataLayer) {
  if (!Array.isArray(dataLayer)) return false;
  return dataLayer.some((e) => {
    if (!e || typeof e !== "object" || typeof e.length !== "number") return false;
    const a = e;
    return a[0] === "consent" && a[1] === "default";
  });
}
function defaultCommands(o = {}) {
  const denied = signals({ necessary: true, preferences: false, analytics: false, marketing: false });
  const cmds = [["consent", "default", { ...denied, wait_for_update: o.waitForUpdate ?? 500 }]];
  if (o.adsDataRedaction !== false) cmds.push(["set", "ads_data_redaction", true]);
  if (o.urlPassthrough) cmds.push(["set", "url_passthrough", true]);
  return cmds;
}
function consentDefaultSnippet(o = {}) {
  const calls = defaultCommands(o).map((c) => `gtag(${c.map((v) => JSON.stringify(v)).join(",")});`);
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}${calls.join("")}`;
}
function consentDefault(w, o) {
  if (hasConsentDefault(w.dataLayer)) return false;
  const g = gtag(w);
  for (const c of defaultCommands(o)) g(...c);
  return true;
}
function consentUpdate(w, c) {
  gtag(w)("consent", "update", signals(c));
}

// src/late.ts
var DCL = "DOMContentLoaded";
var LateEvents = class {
  constructor(doc) {
    this.scripts = /* @__PURE__ */ new WeakSet();
    /** Script ancora attesi prima di chiamare i gestori; `live` conta anche quelli che hanno superato il tempo massimo. */
    this.waiting = 0;
    this.live = 0;
    this.list = [];
    this.undo = [];
    this.jq = null;
    this.onload = null;
    this.running = false;
    this.seen = {};
    var _a;
    this.doc = doc;
    this.win = doc.defaultView;
    const mark = (e) => this.seen[e.type] = true;
    doc.addEventListener(DCL, mark, { capture: true, once: true });
    (_a = this.win) == null ? void 0 : _a.addEventListener("load", mark, { capture: true, once: true });
  }
  /** Prima di inserire uno script riattivato. */
  begin(script) {
    this.scripts.add(script);
    this.waiting++;
    this.live++;
    this.install();
  }
  /** Lo script è stato eseguito, o si è smesso di aspettarlo. */
  ready() {
    this.waiting--;
    this.schedule();
  }
  /** Lo script non eseguirà più niente di sincrono. */
  end() {
    this.live--;
    this.schedule();
  }
  passed(type) {
    var _a, _b, _c;
    if (this.seen[type]) return true;
    const t = (_c = (_b = (_a = this.win) == null ? void 0 : _a.performance) == null ? void 0 : _b.getEntriesByType) == null ? void 0 : _c.call(_b, "navigation")[0];
    if (t) return (type === "load" ? t.loadEventStart : t.domContentLoadedEventStart) > 0;
    return this.doc.readyState === "complete";
  }
  ours() {
    const s = this.doc.currentScript;
    return this.running || !!s && this.scripts.has(s);
  }
  /** true se il gestore va chiamato da qui perché il suo evento è già passato. */
  late(target, type) {
    const known = type === "load" ? target === this.win : type === DCL && (target === this.win || target === this.doc);
    return known && this.ours() && this.passed(type);
  }
  push(type, target, key, run) {
    if (this.list.some((l) => l.type === type && l.target === target && l.key === key)) return;
    this.list.push({ type, target, key, run });
    this.schedule();
  }
  event(type, target) {
    const e = new Event(type);
    for (const [k, value] of [["target", this.doc], ["currentTarget", target]]) Object.defineProperty(e, k, { value });
    return e;
  }
  schedule() {
    if (this.waiting <= 0) setTimeout(() => this.flush());
  }
  flush() {
    if (this.waiting > 0 || this.running) return;
    this.running = true;
    while (this.list.length) {
      const i = Math.max(0, this.list.findIndex((l2) => l2.type === DCL));
      const [l] = this.list.splice(i, 1);
      try {
        l.run();
      } catch (e) {
        setTimeout(() => {
          throw e;
        });
      }
    }
    this.running = false;
    if (this.live <= 0) this.uninstall();
  }
  install() {
    const w = this.win;
    if (!w) return;
    if (!this.undo.length) {
      this.onload = null;
      this.listen(w);
      this.listen(this.doc);
      this.onloadProperty(w);
    }
    this.jquery(w);
  }
  uninstall() {
    for (const f of this.undo.splice(0)) f();
    this.jq = null;
  }
  /** Sostituisce una proprietà e prepara il ripristino, che non tocca un valore messo nel frattempo da altri. */
  swap(o, name, next) {
    const old = Object.getOwnPropertyDescriptor(o, name);
    if (old && !old.configurable) return;
    Object.defineProperty(o, name, { ...next, configurable: true, enumerable: (old == null ? void 0 : old.enumerable) ?? true });
    this.undo.push(() => {
      const now = Object.getOwnPropertyDescriptor(o, name);
      if (!now || now.value !== next.value || now.set !== next.set) return;
      if (old) Object.defineProperty(o, name, old);
      else delete o[name];
    });
  }
  listen(target) {
    const self = this;
    const original = target.addEventListener;
    this.swap(target, "addEventListener", {
      writable: true,
      value: function(type, fn, options) {
        const on = this ?? target;
        if (!fn || !self.late(on, String(type))) return original.apply(on, arguments);
        const signal = typeof options === "object" ? options == null ? void 0 : options.signal : void 0;
        self.push(String(type), on, fn, () => {
          if (signal == null ? void 0 : signal.aborted) return;
          if (typeof fn === "function") fn.call(on, self.event(type, on));
          else fn.handleEvent(self.event(type, on));
        });
      }
    });
  }
  /**
   * `window.onload = f` a pagina caricata. A questi script la proprietà risulta vuota: con il classico
   * `var prima = window.onload; window.onload = function () { prima(); mia(); }` il gestore già scattato girerebbe due volte.
   */
  onloadProperty(w) {
    const old = Object.getOwnPropertyDescriptor(w, "onload");
    if (!(old == null ? void 0 : old.get) || !old.set) return;
    const self = this;
    this.swap(w, "onload", {
      get: () => self.late(w, "load") ? self.onload : old.get.call(w),
      set(fn) {
        if (!self.late(w, "load")) return void old.set.call(w, fn);
        self.onload = typeof fn === "function" ? fn : null;
        self.push("load", w, "onload", () => {
          const f = self.onload;
          self.onload = null;
          f == null ? void 0 : f.call(w, self.event("load", w));
        });
      }
    });
  }
  /** jQuery registra sull'elemento un solo gestore per evento: il secondo `$(window).on('load')` non passa da addEventListener. */
  jquery(w) {
    var _a;
    const jq = w.jQuery;
    const add = (_a = jq == null ? void 0 : jq.event) == null ? void 0 : _a.add;
    if (!jq || !add || jq === this.jq) return;
    this.jq = jq;
    const self = this;
    this.swap(jq.event, "add", {
      writable: true,
      value: function(elem, types, fn, data, ...rest) {
        if (typeof types !== "string" || typeof fn !== "function") return add.call(this, elem, types, fn, data, ...rest);
        const [now, later] = [[], []];
        for (const t of types.split(/\s+/).filter(Boolean)) (self.late(elem, t.split(".")[0]) ? now : later).push(t);
        for (const t of now) {
          const type = t.split(".")[0];
          self.push(type, elem, fn, () => {
            const native = self.event(type, elem);
            fn.call(elem, jq.Event ? new jq.Event(type, { target: self.doc, currentTarget: elem, data }) : native);
          });
        }
        if (later.length || !now.length) return add.call(this, elem, now.length ? later.join(" ") : types, fn, data, ...rest);
      }
    });
  }
};

// src/blocker.ts
var BLOCKED_SELECTOR = 'script[type="text/plain"][data-legal-category],iframe[data-legal-category],[data-legal-src][data-legal-category]:not(script):not(iframe):not(button):not(input)';
var ACTIVE = "data-legal-activated";
var HIDDEN = "data-lc-blocked";
var categoriesOf = (el) => (el.getAttribute("data-legal-category") || "").split(/\s+/).filter(Boolean);
function safeSrc(el, src) {
  try {
    const { protocol } = new URL(src, el.baseURI);
    return /^https?:$/.test(protocol) || !/^(javascript|data|blob|vbscript):$/.test(protocol) && protocol === new URL(el.baseURI).protocol;
  } catch {
    return false;
  }
}
var SKIP = ["type", "src", "data-legal-src", "data-legal-type", ACTIVE];
var policy;
function trusted(value, method) {
  if (policy === void 0) {
    policy = null;
    const tt = globalThis.trustedTypes;
    try {
      if (tt) policy = tt.createPolicy("sitoanorma", { createScript: (s) => s, createScriptURL: (s) => s });
    } catch {
    }
  }
  return policy ? policy[method](value) : value;
}
function runScript(old, late) {
  return new Promise((resolve) => {
    if (!old.isConnected) return resolve();
    const s = old.ownerDocument.createElement("script");
    for (const a of Array.from(old.attributes)) {
      if (SKIP.includes(a.name)) continue;
      try {
        s.setAttributeNode(a.cloneNode());
      } catch {
      }
    }
    const type = old.getAttribute("data-legal-type");
    if (type) s.type = type;
    if (old.nonce) s.nonce = old.nonce;
    s.setAttribute(ACTIVE, "");
    const src = old.getAttribute("data-legal-src") || old.getAttribute("src");
    let wait = false;
    if (src) {
      wait = !old.hasAttribute("async");
      s.async = !wait;
      let done = false;
      const fin = () => {
        if (!done) {
          done = true;
          late.ready();
          resolve();
        }
      };
      s.src = trusted(src, "createScriptURL");
      late.begin(s);
      for (const type2 of ["load", "error"])
        s.addEventListener(type2, () => {
          fin();
          late.end();
        }, { once: true });
      setTimeout(fin, 5e3);
    } else {
      s.text = trusted(old.text, "createScript");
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
var Blocker = class {
  constructor(doc, granted, placeholder) {
    this.queue = Promise.resolve();
    this.placeholders = /* @__PURE__ */ new Map();
    this.observer = null;
    this.refused = /* @__PURE__ */ new WeakSet();
    this.doc = doc;
    this.late = new LateEvents(doc);
    this.granted = granted;
    this.placeholder = placeholder;
  }
  /** Attiva quello che ora è consentito e mette i segnaposto sugli iframe ancora bloccati. */
  scan(root = this.doc) {
    const list = [];
    if (root instanceof Element && root.matches(BLOCKED_SELECTOR)) list.push(root);
    list.push(...Array.from(root.querySelectorAll(BLOCKED_SELECTOR)));
    for (const el of list) this.process(el);
  }
  /** Osserva gli elementi aggiunti dopo (pagine dinamiche). */
  observe(after) {
    if (this.observer || typeof MutationObserver === "undefined") return;
    this.observer = new MutationObserver((records) => {
      let removed = false;
      for (const r of records) {
        removed || (removed = r.removedNodes.length > 0);
        for (const n2 of Array.from(r.addedNodes)) if (n2.nodeType === 1 && n2.isConnected) this.scan(n2);
      }
      if (removed) this.sweep();
      after == null ? void 0 : after();
    });
    this.observer.observe(this.doc.documentElement, { childList: true, subtree: true });
  }
  /** Toglie i segnaposto degli iframe che la pagina ha rimosso. */
  sweep() {
    for (const [el, ph] of this.placeholders) {
      if (el.isConnected) continue;
      ph.remove();
      this.placeholders.delete(el);
    }
  }
  /** Toglie i segnaposto copiati insieme alla pagina (cache di Turbo) che non appartengono a nessun iframe seguito. */
  dropCopies() {
    const own = new Set(this.placeholders.values());
    this.doc.querySelectorAll(".lc-ph[data-legal-placeholder]").forEach((el) => !own.has(el) && el.remove());
  }
  process(el) {
    const cats = categoriesOf(el);
    const src = el.getAttribute("data-legal-src") || el.tagName === "SCRIPT" && el.getAttribute("src");
    const safe = !src || safeSrc(el, src);
    if (!safe && !this.refused.has(el)) {
      this.refused.add(el);
      console.error("[sitoanorma] data-legal-src ammette solo indirizzi http, https o relativi: elemento lasciato bloccato.", el);
    }
    const ok = safe && cats.length > 0 && this.granted(cats);
    if (el.tagName === "SCRIPT") {
      if (ok && !el.hasAttribute(ACTIVE)) {
        el.setAttribute(ACTIVE, "");
        this.queue = this.queue.then(() => {
          if (this.granted(cats)) return runScript(el, this.late);
          el.removeAttribute(ACTIVE);
        }).catch((e) => console.error('[sitoanorma] script non avviato. Con i Trusted Types serve la policy "sitoanorma" nella CSP.', e));
      }
      return;
    }
    if (ok) {
      if (!el.hasAttribute(ACTIVE)) this.activate(el);
    } else if (el.hasAttribute(ACTIVE)) {
      this.deactivate(el);
    } else if (el.tagName === "IFRAME") {
      this.block(el, cats);
    }
  }
  block(el, cats) {
    const old = this.placeholders.get(el);
    if (old) {
      if (old.parentNode !== el.parentNode) el.before(old);
      return;
    }
    if (el.getAttribute("src") && el.getAttribute("src") !== "about:blank") {
      console.warn("[sitoanorma] iframe con src e data-legal-category: il caricamento \xE8 gi\xE0 partito, usa data-legal-src.", el);
    }
    const ph = this.placeholder(el, cats);
    el.setAttribute(HIDDEN, "");
    el.hidden = true;
    el.style.setProperty("display", "none", "important");
    el.before(ph);
    this.placeholders.set(el, ph);
  }
  activate(el) {
    const src = el.getAttribute("data-legal-src");
    const ph = this.placeholders.get(el);
    const hadFocus = !!ph && ph.contains(this.doc.activeElement);
    el.setAttribute(ACTIVE, "");
    if (src) el.setAttribute("src", src);
    if (ph) {
      ph.remove();
      this.placeholders.delete(el);
    }
    if (el.hasAttribute(HIDDEN)) {
      el.removeAttribute(HIDDEN);
      el.hidden = false;
      el.style.removeProperty("display");
    }
    if (hadFocus) el.focus();
  }
  /** Revoca senza ricaricare la pagina: l'embed torna vuoto con il segnaposto (gli script già eseguiti non si possono fermare). */
  deactivate(el) {
    el.removeAttribute(ACTIVE);
    if (el.tagName === "IFRAME") {
      el.setAttribute("src", "about:blank");
      this.block(el, categoriesOf(el));
    } else if (el.hasAttribute("src")) {
      el.removeAttribute("src");
    }
  }
};

// src/dom.ts
function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === void 0) continue;
    el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children) if (c !== null && c !== void 0 && c !== false) el.append(c);
  return el;
}
var SVG = "http://www.w3.org/2000/svg";
function icon(d) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const p = document.createElementNS(SVG, "path");
  p.setAttribute("d", d);
  p.setAttribute("fill", "currentColor");
  svg.append(p);
  return svg;
}
var ICON_CLOSE = "M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 0 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4z";
var ICON_COOKIE = "M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5zm-3.5 7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-7 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2z";
function logo(size = 32) {
  const el = (tag, attrs) => {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const svg = el("svg", { viewBox: "0 0 48 48", width: String(size), height: String(size), "aria-hidden": "true", focusable: "false", class: "lc-logo" });
  const g = el("g", { fill: "none", stroke: "#fff", "stroke-linejoin": "round", transform: "translate(6.5 6) scale(.73)" });
  g.append(
    el("path", { d: "M24 3 6 9.5v13.1C6 33.9 13.7 42.4 24 45c10.3-2.6 18-11.1 18-22.4V9.5L24 3Z", "stroke-width": "3.5" }),
    el("path", { d: "m15.5 24.5 6 6 11-12", "stroke-width": "4", "stroke-linecap": "round" })
  );
  svg.append(el("rect", { width: "48", height: "48", rx: "10", fill: "#1a56db", class: "lc-logo-bg" }), g);
  return svg;
}
var n = 0;
var uid = (p) => `lc-${p}-${++n}`;
var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,iframe,[tabindex]:not([tabindex="-1"])';
function focusables(root) {
  return Array.from(root.querySelectorAll(FOCUSABLE)).filter((e) => e.getClientRects().length > 0 && !e.closest("[hidden],[inert]"));
}
function safeHref(url) {
  if (typeof url !== "string" || !url.trim()) return void 0;
  try {
    if (/^(?:https?|mailto|file):$/.test(new URL(url, document.baseURI).protocol)) return url;
  } catch {
    return url;
  }
  console.warn("[sitoanorma] indirizzo ignorato, servono http, https o un percorso del sito:", url);
  return void 0;
}
function isShown(el) {
  return !!el && el.isConnected && el.getClientRects().length > 0;
}

// src/ui.ts
var BRAND_NAME = "SitoANorma";
var CREDIT_TEXT = "SitoANorma.it";
var CREDIT_URL = "https://sitoanorma.it/?utm_source=banner&utm_medium=referral";
var themed = (ctx, el) => {
  if (ctx.theme !== "auto") el.setAttribute("data-lc-theme", ctx.theme);
  if (ctx.brand !== "none") el.setAttribute("data-lc-brand", ctx.brand);
  if (ctx.look === "neutral") el.setAttribute("data-lc-look", "neutral");
  return el;
};
function header(ctx, title) {
  const brand = ctx.brand === "sitoanorma";
  const name = brand && ctx.brandName;
  return h("div", { class: name ? "lc-head lc-head-2" : "lc-head" }, [
    brand ? logo(40) : null,
    h("div", { class: "lc-head-text" }, [name ? h("span", { class: "lc-brand-name" }, [BRAND_NAME]) : null, title])
  ]);
}
var closeButton = (label, attrs) => h("button", { type: "button", class: "lc-x", "aria-label": label, title: label, ...attrs }, [icon(ICON_CLOSE)]);
var btn = (action, label, alt = false, extra = {}) => h("button", { type: "button", class: alt ? "lc-btn lc-btn-alt" : "lc-btn lc-btn-main", "data-legal-action": action, ...extra }, [label]);
function description(ctx, id) {
  const { t } = ctx;
  const purposes = joinList(ctx.categories.filter((c) => c !== "necessary").map((c) => t.purposes[c]).filter(Boolean), t.and);
  const text = format(t.description, { purposes });
  const parts = text.split("{cookiePolicy}");
  const p = h("p", { id, class: "lc-desc" });
  parts.forEach((part, i) => {
    if (i > 0) {
      p.append(ctx.cookiePolicyUrl ? h("a", { href: ctx.cookiePolicyUrl, "data-legal": "cookie-policy" }, [t.cookiePolicyLink]) : t.cookiePolicyLink);
    }
    p.append(part);
  });
  return p;
}
function renderBanner(ctx) {
  const { t } = ctx;
  const title = uid("title");
  const desc = uid("desc");
  return themed(
    ctx,
    h(
      "div",
      { class: "lc lc-banner", "data-legal": "cookie-banner", role: "dialog", "aria-modal": "false", "aria-labelledby": title, "aria-describedby": desc, tabindex: "-1", hidden: true },
      [
        header(ctx, h("h2", { id: title, class: "lc-title" }, [t.title])),
        description(ctx, desc),
        ctx.privacyPolicyUrl ? h("p", { class: "lc-links" }, [h("a", { href: ctx.privacyPolicyUrl, "data-legal": "privacy-policy" }, [t.privacyLink])]) : null,
        // Garante 2021: «Rifiuta» con la stessa evidenza di «Accetta» (stessa classe, stessa dimensione, stesso livello).
        // TODO(LEGAL-REVIEW): «Personalizza» ha uno stile secondario (contorno): le linee guida chiedono pari evidenza solo tra
        // accettazione e rifiuto.
        h("div", { class: "lc-actions" }, [btn("reject", t.reject), btn("accept", t.accept), btn("settings", t.settings, true, { "aria-haspopup": "dialog" })]),
        // La X chiude senza consenso: equivale a «Rifiuta» (SPEC, azione close).
        closeButton(t.close, { "data-legal-action": "close" })
      ]
    )
  );
}
function serviceItem(ctx, s) {
  var _a, _b;
  const { t } = ctx;
  const rows = [
    [t.provider, s.provider],
    [t.purpose, s.purpose],
    [t.country, s.country],
    [t.transfer, s.transfer]
  ];
  const dl = h("dl", { class: "lc-dl" });
  for (const [k, v] of rows) if (v) dl.append(h("dt", {}, [k]), h("dd", {}, [v]));
  const policy2 = safeHref(s.policy);
  const typed = !!((_a = s.cookies) == null ? void 0 : _a.some((c) => c.type));
  const cookies = ((_b = s.cookies) == null ? void 0 : _b.length) ? h("table", { class: "lc-table" }, [
    h("caption", { class: "lc-sr" }, [`${t.cookieName}: ${s.name}`]),
    h("thead", {}, [h("tr", {}, [h("th", { scope: "col" }, [t.cookieName]), typed ? h("th", { scope: "col" }, [t.cookieType]) : null, h("th", { scope: "col" }, [t.cookieDuration])])]),
    h("tbody", {}, s.cookies.map((c) => h("tr", {}, [h("td", {}, [h("code", {}, [c.name])]), typed ? h("td", {}, [t.storageTypes[c.type ?? "cookie"]]) : null, h("td", {}, [c.duration])])))
  ]) : null;
  return h("li", { class: "lc-svc", "data-legal-service": s.id }, [
    h("p", { class: "lc-svc-name" }, [s.name]),
    dl.childNodes.length ? dl : null,
    cookies,
    policy2 ? h("p", {}, [h("a", { href: policy2, rel: "noopener", target: "_blank" }, [t.providerPolicy, h("span", { class: "lc-sr" }, [` ${s.name} ${t.newWindow}`])])]) : null
  ]);
}
function renderPrefs(ctx) {
  const { t } = ctx;
  const title = uid("ptitle");
  const desc = uid("pdesc");
  const services = byCategory(ctx.services);
  const self = {
    id: "legal-consent",
    name: t.selfName,
    category: "necessary",
    purpose: t.selfPurpose,
    cookies: [
      { name: "legal_consent", duration: format(t.months, { n: String(ctx.maxAgeMonths) }), type: "cookie" },
      { name: "legal-consent", duration: format(t.months, { n: String(ctx.maxAgeMonths) }), type: "localStorage" }
    ]
  };
  const list = h("ul", { class: "lc-cats" });
  for (const c of ctx.categories) {
    const id = uid(`c-${c}`);
    const d = uid(`d-${c}`);
    const svcs = c === "necessary" ? [self, ...services.necessary] : services[c];
    const necessary = c === "necessary";
    list.append(
      h("li", { class: "lc-cat" }, [
        h("div", { class: "lc-cat-head" }, [
          // Mai già spuntate, tranne "necessary" (spuntata e disabilitata): SPEC e Garante 2021.
          h("input", { type: "checkbox", id, "data-legal-category": c, "aria-describedby": d, checked: necessary, disabled: necessary }),
          h("label", { for: id, class: "lc-cat-label" }, [t.categories[c].label]),
          necessary ? h("span", { class: "lc-badge" }, [t.alwaysOn]) : null
        ]),
        h("p", { id: d, class: "lc-cat-desc" }, [t.categories[c].description]),
        h("details", { class: "lc-details" }, [
          h("summary", {}, [`${t.services} (${svcs.length === 1 ? t.serviceCountOne : format(t.serviceCount, { n: String(svcs.length) })})`]),
          svcs.length ? h("ul", { class: "lc-svcs" }, svcs.map((s) => serviceItem(ctx, s))) : h("p", {}, [t.noServices])
        ])
      ])
    );
  }
  const descP = h("p", { id: desc }, [t.prefsDescription]);
  if (ctx.cookiePolicyUrl) descP.append(" ", h("a", { href: ctx.cookiePolicyUrl, "data-legal": "cookie-policy" }, [t.cookiePolicyLink.charAt(0).toUpperCase() + t.cookiePolicyLink.slice(1)]));
  return themed(
    ctx,
    h("dialog", { class: "lc lc-prefs", "data-legal": "cookie-preferences", "aria-labelledby": title, "aria-describedby": desc }, [
      h("div", { class: "lc-p-head" }, [header(ctx, h("h2", { id: title, class: "lc-title", tabindex: "-1", "data-lc-focus": "" }, [t.prefsTitle])), closeButton(t.prefsClose, { "data-lc-dismiss": "" })]),
      h("div", { class: "lc-p-body" }, [descP, list]),
      h("div", { class: "lc-p-foot" }, [
        h("div", { class: "lc-actions" }, [btn("reject", t.reject), btn("accept", t.accept), btn("save", t.save)]),
        ctx.credit ? h("p", { class: "lc-credit" }, [h("a", { href: CREDIT_URL, rel: "nofollow noopener", target: "_blank" }, [CREDIT_TEXT])]) : null
      ])
    ])
  );
}
function renderReopen(ctx, position, label = true) {
  const t = ctx.t.reopen;
  return themed(
    ctx,
    h(
      "button",
      { type: "button", class: ["lc lc-reopen", ctx.brand !== "none" ? "lc-reopen-logo" : "", label ? "" : "lc-reopen-icon"].filter(Boolean).join(" "), "data-legal-action": "reopen", "data-lc-pos": position, "aria-haspopup": "dialog", title: label ? null : t, hidden: true },
      [ctx.brand !== "none" ? logo(32) : icon(ICON_COOKIE), h("span", { class: label ? null : "lc-sr" }, [t])]
    )
  );
}
function renderStatus() {
  return h("div", { class: "lc lc-sr", role: "status", "aria-live": "polite" });
}
function renderPlaceholder(ctx, iframe, cats, serviceName) {
  const { t } = ctx;
  const known = cats.filter((c) => c in t.categories);
  const category = joinList(known.map((c) => t.categories[c].label), t.and) || cats.join(", ");
  const ph = themed(
    ctx,
    h("div", { class: "lc lc-ph", role: "group", "aria-label": format(t.placeholderLabel, { service: serviceName }), "data-legal-placeholder": iframe.getAttribute("data-legal-service") || "" }, [
      h("p", {}, [format(t.placeholder, { service: serviceName, category })]),
      h("div", { class: "lc-actions" }, [
        btn("accept", format(t.placeholderAccept, { category }), false, { "data-legal-category": cats.join(" ") }),
        btn("settings", t.reopen, true, { "aria-haspopup": "dialog" })
      ])
    ])
  );
  const w = iframe.getAttribute("width");
  const hgt = iframe.getAttribute("height");
  if (w) ph.style.width = /^\d+$/.test(w) ? `${w}px` : w;
  if (w && hgt && /^\d+$/.test(w) && /^\d+$/.test(hgt)) ph.style.aspectRatio = `${w} / ${hgt}`;
  else if (hgt) ph.style.minHeight = /^\d+$/.test(hgt) ? `${hgt}px` : hgt;
  return ph;
}

// src/options.ts
var DEFAULT_DARK_SELECTOR = "html.dark";
function reopenSettings(config) {
  const r = config.reopenButton;
  if (r === false) return null;
  const fallback = config.brand === "sitoanorma" ? "bottom-right" : "bottom-left";
  if (r === "bottom-left" || r === "bottom-right") return { position: r, label: false };
  if (r && typeof r === "object") {
    const position = r.position === "bottom-left" || r.position === "bottom-right" ? r.position : fallback;
    return { position, label: r.label === true };
  }
  return { position: fallback, label: false };
}
function pickCategories(configured, used) {
  if (configured) return CATEGORIES.filter((c) => c === "necessary" || configured.includes(c));
  const u = new Set(used);
  return CATEGORIES.filter((c) => c === "necessary" || u.has(c));
}
var MIN_SUGGESTED_MONTHS = 6;
var MAX_MONTHS = 12;
var rawMonths = (v) => {
  const n2 = typeof v === "string" || typeof v === "number" ? Number(v) : NaN;
  return Number.isFinite(n2) && n2 > 0 ? Math.max(1, Math.round(n2)) : 0;
};
function monthsOf(v) {
  const n2 = rawMonths(v);
  return n2 ? Math.min(MAX_MONTHS, n2) : 6;
}
function monthsNotice(v) {
  const n2 = rawMonths(v);
  if (n2 > MAX_MONTHS) return `[sitoanorma] maxAgeMonths: ${n2} mesi ridotti a ${MAX_MONTHS}. La scelta va rinnovata almeno una volta l'anno.`;
  if (n2 && n2 < MIN_SUGGESTED_MONTHS)
    return `[sitoanorma] maxAgeMonths: ${n2} ${n2 === 1 ? "mese" : "mesi"}. Le linee guida cookie del Garante (10/06/2021, parr. 6.2 e 7.1) chiedono di non riproporre il banner prima di 6 mesi, salvo cambi delle condizioni: valuta 6.`;
  return null;
}
function samePage(current, url) {
  if (!url) return false;
  try {
    const a = new URL(current);
    const b = new URL(url, current);
    const path = (u) => u.pathname.replace(/\/(?:index\.html)?$/, "") || "/";
    return a.origin === b.origin && path(a) === path(b) && (!b.hash || a.hash === b.hash);
  } catch {
    return false;
  }
}
function isDevHost(hostname) {
  const h2 = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return h2 === "localhost" || h2 === "127.0.0.1" || h2 === "::1" || h2.endsWith(".localhost") || h2.endsWith(".local");
}
function throttle(fn, ms, timer = { set: setTimeout, clear: clearTimeout }) {
  let last = -Infinity;
  let pending = null;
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

// src/styles.css
var styles_default = ':where(.lc){--lc-bg: #ffffff;--lc-fg: #0b1f4d;--lc-muted: #5c6f82;--lc-border: #d5dce6;--lc-surface: #f2f6fe;--lc-accent: #1a56db;--lc-accent-hover: #0b1f4d;--lc-accent-fg: #ffffff;--lc-link: #1a56db;--lc-focus: #1a56db;--lc-overlay: rgba(11, 31, 77, .55);--lc-radius: 1rem;--lc-btn-radius: .625rem;--lc-shadow: 0 .25rem .75rem rgba(11, 31, 77, .08), 0 1.25rem 3rem rgba(11, 31, 77, .16);--lc-font: "IBM Plex Sans", "IBM Plex Sans Variable", var(--font-plex, system-ui), system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;--lc-title-weight: 600;--lc-title-tracking: -.01em;--lc-banner-top: 4px;--lc-banner-top-color: var(--lc-accent);--lc-panel-bg: var(--lc-surface);--lc-alt-border: var(--lc-accent);--lc-alt-fg: var(--lc-link);--lc-z: 2147483000;--lc-duration: .2s;--lc-ease: cubic-bezier(.2, .8, .2, 1);--lc-brand-name-color: var(--lc-muted);--lc-brand-name-size: .8125rem;--lc-reopen-size: 3rem}:where(.lc[data-lc-theme=dark]){--lc-bg: #0f1d3d;--lc-fg: #f2f6fe;--lc-muted: #b9c6da;--lc-border: #3a4d75;--lc-surface: #17284f;--lc-accent: #8fb0f7;--lc-accent-hover: #c3d4fb;--lc-accent-fg: #0b1f4d;--lc-link: #a9c3fa;--lc-focus: #a9c3fa;--lc-overlay: rgba(3, 8, 20, .72);--lc-shadow: 0 1.25rem 3rem rgba(0, 0, 0, .55)}@media(prefers-color-scheme:dark){:where(.lc:not([data-lc-theme=light])){--lc-bg: #0f1d3d;--lc-fg: #f2f6fe;--lc-muted: #b9c6da;--lc-border: #3a4d75;--lc-surface: #17284f;--lc-accent: #8fb0f7;--lc-accent-hover: #c3d4fb;--lc-accent-fg: #0b1f4d;--lc-link: #a9c3fa;--lc-focus: #a9c3fa;--lc-overlay: rgba(3, 8, 20, .72);--lc-shadow: 0 1.25rem 3rem rgba(0, 0, 0, .55)}}:where(.lc[data-lc-look=neutral]){--lc-bg: #ffffff;--lc-fg: #1b1b1f;--lc-muted: #45464d;--lc-border: #80838c;--lc-surface: #f2f3f5;--lc-accent: #1d4ed8;--lc-accent-hover: #1e3a9e;--lc-accent-fg: #ffffff;--lc-link: #1d4ed8;--lc-focus: #1d4ed8;--lc-overlay: rgba(15, 17, 21, .6);--lc-radius: .75rem;--lc-btn-radius: .5rem;--lc-shadow: 0 .5rem 2rem rgba(0, 0, 0, .25);--lc-font: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;--lc-title-weight: 700;--lc-title-tracking: normal;--lc-banner-top: 1px;--lc-banner-top-color: var(--lc-border);--lc-panel-bg: transparent;--lc-alt-border: var(--lc-fg);--lc-alt-fg: var(--lc-fg)}:where(.lc[data-lc-look=neutral][data-lc-theme=dark]){--lc-bg: #1c1e23;--lc-fg: #f1f2f4;--lc-muted: #c5c8cf;--lc-border: #8a8f99;--lc-surface: #272a31;--lc-accent: #9bbcff;--lc-accent-hover: #c0d4ff;--lc-accent-fg: #0b1530;--lc-link: #a9c4ff;--lc-focus: #a9c4ff;--lc-overlay: rgba(0, 0, 0, .72);--lc-shadow: 0 .5rem 2rem rgba(0, 0, 0, .6)}@media(prefers-color-scheme:dark){:where(.lc[data-lc-look=neutral]:not([data-lc-theme=light])){--lc-bg: #1c1e23;--lc-fg: #f1f2f4;--lc-muted: #c5c8cf;--lc-border: #8a8f99;--lc-surface: #272a31;--lc-accent: #9bbcff;--lc-accent-hover: #c0d4ff;--lc-accent-fg: #0b1530;--lc-link: #a9c4ff;--lc-focus: #a9c4ff;--lc-overlay: rgba(0, 0, 0, .72);--lc-shadow: 0 .5rem 2rem rgba(0, 0, 0, .6)}}.lc,.lc *,.lc *:before,.lc *:after{box-sizing:border-box}.lc{font-family:var(--lc-font);font-size:max(1rem,16px);font-weight:400;line-height:1.5;color:var(--lc-fg);text-align:left;letter-spacing:normal;text-transform:none;word-break:normal;overflow-wrap:anywhere}.lc[hidden],.lc [hidden]{display:none!important}.lc h2{font-size:1.125em;font-weight:var(--lc-title-weight);letter-spacing:var(--lc-title-tracking);line-height:1.3;margin:0 0 .5em;color:inherit}.lc p{margin:0 0 .75em}.lc a{color:var(--lc-link);text-decoration:underline;text-underline-offset:.15em}.lc a:hover{text-decoration-thickness:2px}.lc button{font:inherit;margin:0}.lc :focus-visible,:where(.lc):focus-visible{outline:3px solid var(--lc-focus);outline-offset:2px}.lc [tabindex="-1"]:focus,:where(.lc[tabindex="-1"]):focus{outline:none}.lc-sr{position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;white-space:nowrap!important;border:0!important}.lc-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:1rem}.lc-btn{flex:1 1 10rem;min-height:2.75rem;padding:.5rem 1rem;border:2px solid var(--lc-accent);border-radius:var(--lc-btn-radius);font-weight:600;line-height:1.25;text-align:center;cursor:pointer}.lc-btn-main{background:var(--lc-accent);color:var(--lc-accent-fg)}.lc-btn-main:hover{background:var(--lc-accent-hover);border-color:var(--lc-accent-hover)}.lc-btn-alt{background:transparent;color:var(--lc-alt-fg);border-color:var(--lc-alt-border)}.lc-btn-alt:hover{background:var(--lc-surface)}.lc-x{display:inline-flex;align-items:center;justify-content:center;flex:none;width:2.75rem;height:2.75rem;padding:0;border:0;border-radius:var(--lc-btn-radius);background:transparent;color:var(--lc-fg);cursor:pointer}.lc-x:hover{background:var(--lc-surface)}.lc-head{display:flex;align-items:center;gap:.75rem;min-width:0;margin:0 0 .5em}.lc-head-text{display:flex;flex-direction:column;min-width:0}.lc-head .lc-title{margin:0}.lc-brand-name{display:block;font-size:var(--lc-brand-name-size);font-weight:500;line-height:1.25;letter-spacing:.02em;color:var(--lc-brand-name-color)}.lc-logo{flex:none;display:block}.lc-head .lc-logo{width:2rem;height:2rem}.lc-head-2 .lc-logo{width:calc(var(--lc-brand-name-size) * 1.25 + 1.125em * 1.3);height:calc(var(--lc-brand-name-size) * 1.25 + 1.125em * 1.3)}.lc-banner{position:fixed;z-index:var(--lc-z);left:1rem;right:1rem;bottom:1rem;max-width:60rem;margin:0 auto;max-height:calc(100vh - 2rem);overflow:auto;padding:1.25rem;background:var(--lc-bg);border:1px solid var(--lc-border);border-top:var(--lc-banner-top) solid var(--lc-banner-top-color);border-radius:var(--lc-radius);box-shadow:var(--lc-shadow)}@supports (max-height: 100dvh){.lc-banner{max-height:calc(100dvh - 2rem)}}.lc-banner .lc-head{padding-right:2.75rem}.lc-banner .lc-x{position:absolute;top:.5rem;right:.5rem}.lc-desc,.lc-cat-desc{color:var(--lc-muted)}.lc-links{margin:0}.lc-prefs{width:min(42rem,calc(100% - 1rem));max-width:none;max-height:calc(100% - 1rem);margin:auto;padding:0;overflow:auto;color:var(--lc-fg);background:var(--lc-bg);border:1px solid var(--lc-border);border-radius:var(--lc-radius);box-shadow:var(--lc-shadow)}.lc-prefs::backdrop{background:#0f111599;background:var(--lc-overlay, rgba(15, 17, 21, .6))}.lc-p-head{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.75rem .75rem .75rem 1.25rem;border-bottom:1px solid var(--lc-border);background:var(--lc-panel-bg)}.lc-p-head .lc-head{flex:1 1 auto;margin:0}.lc-p-body{padding:1rem 1.25rem}.lc-p-foot{padding:0 1.25rem 1rem;border-top:1px solid var(--lc-border);background:var(--lc-panel-bg)}@media(min-height:34rem){.lc-prefs:where([open]){display:flex;flex-direction:column;overflow:hidden}.lc-p-body{flex:1 1 auto;overflow:auto}}.lc-cats,.lc-svcs{list-style:none;margin:0;padding:0}.lc-cat{padding:.875rem 0;border-top:1px solid var(--lc-border)}.lc-cat:first-child{border-top:0}.lc-cat-head{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}.lc-cat-head input{flex:none;width:1.5rem;height:1.5rem;margin:0;accent-color:var(--lc-accent);cursor:pointer}.lc-cat-head input:disabled{cursor:not-allowed}.lc-cat-label{flex:1 1 auto;font-weight:600;cursor:pointer}.lc-badge{font-size:.875em;color:var(--lc-muted)}.lc-cat-desc{margin:.375rem 0 .375rem 2.25rem}.lc-details{margin-left:2.25rem}.lc-details summary{cursor:pointer;color:var(--lc-link);text-decoration:underline;text-underline-offset:.15em;padding:.25rem 0}.lc-svc{margin-top:.75rem;padding:.75rem;background:var(--lc-surface);border-radius:var(--lc-btn-radius)}.lc-svc-name{font-weight:600;margin-bottom:.25em}.lc-dl{margin:0 0 .5em}.lc-dl dt{font-weight:600;font-size:.875em}.lc-dl dd{margin:0 0 .25em}.lc-table{width:100%;border-collapse:collapse;margin:0 0 .5em;font-size:.875em}.lc-table th,.lc-table td{text-align:left;padding:.25em .5em .25em 0;border-bottom:1px solid var(--lc-border);vertical-align:top}.lc-credit{margin:.75rem 0 0;font-size:.875em;text-align:center}.lc-credit a{display:inline-block;min-height:24px;padding:.125rem .25rem;line-height:20px;color:var(--lc-muted);text-decoration:underline;text-decoration-color:currentColor;text-underline-offset:.15em}.lc-credit a:hover{color:var(--lc-fg)}.lc-table code{font-family:ui-monospace,Consolas,monospace;font-size:1em}.lc-reopen{position:fixed;z-index:calc(var(--lc-z) - 1);bottom:1rem;left:1rem;display:inline-flex;align-items:center;gap:.375rem;min-height:2.75rem;padding:.5rem .875rem;background:var(--lc-bg);color:var(--lc-fg);border:1px solid var(--lc-border);border-radius:999px;box-shadow:var(--lc-shadow);font-size:max(.875rem,14px);font-weight:600;line-height:1.2;cursor:pointer}.lc-reopen:where([data-lc-pos=bottom-right]){left:auto;right:1rem}.lc-reopen:where([data-lc-hidden]){visibility:hidden;opacity:0;pointer-events:none}.lc-reopen svg{flex:none}.lc-reopen:where(:hover){background:var(--lc-surface)}.lc-reopen .lc-logo{width:2rem;height:2rem}.lc-reopen:where(.lc-reopen-logo){padding:.25rem .875rem .25rem .3125rem}.lc-reopen-icon{justify-content:center;width:var(--lc-reopen-size);height:var(--lc-reopen-size);min-height:0;padding:0}.lc-reopen-icon:where(.lc-reopen-logo){padding:0;border:0;background:transparent;overflow:hidden;border-radius:calc(var(--lc-reopen-size) * 10 / 48)}.lc-reopen-icon .lc-logo{width:100%;height:100%}.lc-ph{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25rem;max-width:100%;min-height:10rem;padding:1.25rem;margin:0 0 1rem;text-align:center;background:var(--lc-surface);border:1px dashed var(--lc-border);border-radius:var(--lc-radius)}.lc-ph p{margin:0;max-width:36rem}.lc-ph .lc-actions{justify-content:center;margin-top:.75rem}.lc-ph .lc-btn{flex:0 1 auto}@media(max-width:30rem){.lc-banner{left:.5rem;right:.5rem;bottom:.5rem;padding:1rem;max-height:calc(100vh - 1rem)}.lc-btn{flex-basis:100%}.lc-cat-desc,.lc-details{margin-left:0}.lc-p-head{padding-left:1rem}.lc-p-body{padding:.75rem 1rem}.lc-p-foot{padding:0 1rem .75rem}}@media(prefers-reduced-motion:no-preference){.lc-banner:where(:not([hidden])){animation:lc-in var(--lc-duration) var(--lc-ease)}.lc-banner:where([data-lc-leaving]){animation:lc-out var(--lc-duration) var(--lc-ease) forwards}.lc-btn,.lc-x{transition:background-color var(--lc-duration) var(--lc-ease),border-color var(--lc-duration) var(--lc-ease),color var(--lc-duration) var(--lc-ease),transform var(--lc-duration) var(--lc-ease)}.lc-btn:active,.lc-x:active{transform:scale(.97)}.lc-reopen{transition:background-color var(--lc-duration) var(--lc-ease),transform var(--lc-duration) var(--lc-ease),opacity var(--lc-duration) var(--lc-ease),visibility var(--lc-duration)}.lc-reopen:where(:not([hidden])){animation:lc-pop calc(var(--lc-duration) * 1.5) var(--lc-ease)}.lc-reopen:where(:hover){transform:scale(1.05)}.lc-reopen:where(:active){transform:scale(.95)}:where(dialog).lc-prefs{opacity:0;transform:scale(.96);transition:opacity var(--lc-duration) var(--lc-ease),transform var(--lc-duration) var(--lc-ease);transition:opacity var(--lc-duration) var(--lc-ease),transform var(--lc-duration) var(--lc-ease),overlay var(--lc-duration) allow-discrete,display var(--lc-duration) allow-discrete}:where(dialog).lc-prefs:where([open]){opacity:1;transform:none}@starting-style{:where(dialog).lc-prefs:where([open]){opacity:0;transform:scale(.96)}}.lc-prefs::backdrop{opacity:0;transition:opacity var(--lc-duration) var(--lc-ease);transition:opacity var(--lc-duration) var(--lc-ease),overlay var(--lc-duration) allow-discrete,display var(--lc-duration) allow-discrete}.lc-prefs:where([open])::backdrop{opacity:1}@starting-style{.lc-prefs:where([open])::backdrop{opacity:0}}}@keyframes lc-in{0%{opacity:0;transform:translateY(.75rem)}}@keyframes lc-out{to{opacity:0;transform:translateY(.75rem)}}@keyframes lc-pop{0%{opacity:0;transform:scale(.8)}}@media(forced-colors:active){.lc-btn,.lc-reopen,.lc-banner,.lc-prefs{border:2px solid ButtonText}.lc-logo-bg{fill:CanvasText}.lc-logo g{stroke:Canvas}}@media print{.lc-banner,.lc-reopen{display:none!important}}';

// src/consent.ts
var VERSION = "0.23.0";
var NONE = {};
function init(config = {}, scriptNonce) {
  var _a;
  const w = window;
  const doc = document;
  if (w.legalConsent && w.legalConsent.__lc) return w.legalConsent;
  const lang = pickLang(config.lang, doc.documentElement.lang);
  const t = getTexts(lang, config.texts);
  const maxAgeMonths = monthsOf(config.maxAgeMonths);
  const monthsWarning = monthsNotice(config.maxAgeMonths);
  if (monthsWarning) console.warn(monthsWarning);
  const reloadOnRevoke = config.reloadOnRevoke !== false;
  const debug = config.debug === true || isDevHost(location.hostname);
  const motion = () => {
    var _a2;
    return !!((_a2 = w.matchMedia) == null ? void 0 : _a2.call(w, "(prefers-reduced-motion: no-preference)").matches);
  };
  const gcm = config.googleConsentMode ? config.googleConsentMode === true ? {} : config.googleConsentMode : null;
  const pageDeclaration = () => {
    var _a2;
    return parseDeclaration((_a2 = doc.querySelector(DECLARATION_SELECTOR)) == null ? void 0 : _a2.textContent);
  };
  const configPolicy = config.policyVersion === void 0 || config.policyVersion === null ? void 0 : String(config.policyVersion);
  let policy2 = configPolicy ?? ((_a = pageDeclaration()) == null ? void 0 : _a.updated) ?? "";
  const readCookies = () => {
    try {
      return doc.cookie;
    } catch {
      return "";
    }
  };
  const writeCookie = (c) => {
    try {
      doc.cookie = c;
    } catch {
    }
  };
  const readStored = () => {
    let ls = null;
    try {
      ls = w.localStorage.getItem(STORAGE_KEY);
    } catch {
    }
    return newest(parseState(ls), parseState(readCookie(readCookies(), COOKIE_NAME)));
  };
  const valid = (s) => s && isStillValid(s, { policy: policy2, maxAgeMonths }) ? s : null;
  let state = valid(readStored());
  if (gcm) {
    consentDefault(w, gcm);
    if (state) consentUpdate(w, state.categories);
  }
  let banner = null;
  let prefs = null;
  let reopen = null;
  let status = null;
  let services = [];
  let ui = null;
  let blocker = null;
  let opener = null;
  let bannerOpener = null;
  let prefsOpen = false;
  let resize = null;
  let leaving = null;
  let reopenForced = null;
  let style = null;
  const drawn = /* @__PURE__ */ new WeakSet();
  let reopenWanted = false;
  const scrollPadding = doc.documentElement.style.scrollPaddingBottom;
  let bannerSuspended = false;
  const isModal = () => config.lockScroll !== false && !samePage(location.href, config.cookiePolicyUrl) && !samePage(location.href, config.privacyPolicyUrl);
  let unlock = null;
  const granted = (cats) => !!state && cats.every((c) => isCategory(c) && state.categories[c]);
  const persist = (s) => {
    const domain = config.cookieDomain;
    try {
      if (s) w.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      else w.localStorage.removeItem(STORAGE_KEY);
    } catch {
    }
    if (domain || !s) writeCookie(expiredCookieString(COOKIE_NAME));
    if (s) writeCookie(cookieString(s, { secure: location.protocol === "https:", domain, maxAgeMonths }));
    else if (domain) writeCookie(expiredCookieString(COOKIE_NAME, domain));
  };
  const clearCookies = (cats) => {
    const kept = new Set(services.filter((s) => !cats.includes(s.category)).flatMap((s) => (s.cookies ?? []).map((c) => c.name)));
    const entries = services.filter((s) => cats.includes(s.category)).flatMap((s) => (s.cookies ?? []).filter((c) => !kept.has(c.name)));
    const names = (type) => entries.filter((c) => (c.type ?? "cookie") === type).map((c) => c.name);
    const cookies = names("cookie");
    if (cookies.length) for (const name of matchCookieNames(readCookies(), cookies)) for (const d of cookieDomains(location.hostname)) writeCookie(expiredCookieString(name, d));
    for (const type of ["localStorage", "sessionStorage"]) {
      const patterns = names(type);
      if (!patterns.length) continue;
      try {
        for (const key of matchNames(Object.keys(w[type]), patterns)) if (key !== STORAGE_KEY) w[type].removeItem(key);
      } catch {
      }
    }
  };
  const shownCategories = () => {
    const used = new Set(services.map((s) => s.category));
    doc.querySelectorAll(BLOCKED_SELECTOR).forEach((el) => categoriesOf(el).forEach((c) => used.add(c)));
    const cats = pickCategories(config.categories, used);
    if (cats.length === 1 && debug) {
      console.warn("[sitoanorma] nessuna categoria da chiedere: n\xE9 categories, n\xE9 servizi, n\xE9 elementi data-legal-category. Il banner non viene mostrato.");
    }
    return cats;
  };
  const nothingToAsk = () => !!ui && ui.categories.length < 2;
  const darkSelector = config.darkSelector || DEFAULT_DARK_SELECTOR;
  const classTheme = () => {
    var _a2;
    try {
      return doc.documentElement.matches(darkSelector) || !!((_a2 = doc.body) == null ? void 0 : _a2.matches(darkSelector)) ? "dark" : "light";
    } catch {
      console.warn(`[sitoanorma] darkSelector non valido: ${darkSelector}`);
      return "light";
    }
  };
  const applyTheme = () => {
    if (!ui) return;
    const next = classTheme();
    if (next === ui.theme) return;
    ui.theme = next;
    for (const el of [banner, prefs, reopen, ...Array.from(doc.querySelectorAll(".lc-ph"))]) if (el == null ? void 0 : el.hasAttribute("data-lc-theme")) el.setAttribute("data-lc-theme", next);
  };
  const updateReopen = () => {
    if (!reopen) return;
    reopen.hidden = !reopenWanted;
    let hide = reopenForced;
    if (hide === null && config.reopenHidden) {
      try {
        hide = !!config.reopenHidden();
      } catch (e) {
        console.error("[sitoanorma] reopenHidden", e);
        hide = false;
      }
    }
    if (hide) reopen.setAttribute("data-lc-hidden", "");
    else reopen.removeAttribute("data-lc-hidden");
  };
  const showReopen = (v) => {
    reopenWanted = v;
    updateReopen();
  };
  const allOf = (v) => {
    const o = {};
    for (const c of ui ? ui.categories : CATEGORIES) o[c] = v;
    return o;
  };
  const setPadding = () => {
    if (banner && isShown(banner)) doc.documentElement.style.scrollPaddingBottom = `${banner.getBoundingClientRect().height + 16}px`;
  };
  const lock = () => {
    var _a2, _b, _c;
    if (!isModal() || unlock) return;
    const html = doc.documentElement;
    const body = doc.body;
    const hs = html.style;
    const bs = body.style;
    const saved = { overflow: hs.overflow, gutter: hs.getPropertyValue("scrollbar-gutter"), pad: hs.paddingRight, overscroll: hs.getPropertyValue("overscroll-behavior") };
    const bar = w.innerWidth - html.clientWidth;
    if (bar > 0) {
      if ((_b = (_a2 = w.CSS) == null ? void 0 : _a2.supports) == null ? void 0 : _b.call(_a2, "scrollbar-gutter: stable")) {
        if (getComputedStyle(html).getPropertyValue("scrollbar-gutter").indexOf("stable") < 0) hs.setProperty("scrollbar-gutter", "stable");
      } else hs.paddingRight = `${(parseFloat(getComputedStyle(html).paddingRight) || 0) + bar}px`;
    }
    hs.overflow = "hidden";
    hs.setProperty("overscroll-behavior", "none");
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    const x = w.scrollX;
    const y = w.scrollY;
    const refOf = () => Array.from(body.children).find((el) => !/^(fixed|absolute)$/.test(getComputedStyle(el).position) && !el.hidden);
    const refTop = ios ? ((_c = refOf()) == null ? void 0 : _c.getBoundingClientRect().top) ?? null : null;
    const savedBody = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width };
    if (ios) {
      bs.position = "fixed";
      bs.top = `${-y}px`;
      bs.left = `${-x}px`;
      bs.right = "0";
      bs.width = "100%";
      const ref = refOf();
      if (ref) {
        const delta = ref.getBoundingClientRect().top - (refTop ?? 0);
        if (refTop !== null && delta) bs.top = `${-y - delta}px`;
      }
    }
    unlock = () => {
      unlock = null;
      hs.overflow = saved.overflow;
      hs.paddingRight = saved.pad;
      if (saved.gutter) hs.setProperty("scrollbar-gutter", saved.gutter);
      else hs.removeProperty("scrollbar-gutter");
      if (saved.overscroll) hs.setProperty("overscroll-behavior", saved.overscroll);
      else hs.removeProperty("overscroll-behavior");
      if (ios) {
        Object.assign(bs, savedBody);
        w.scrollTo(x, y);
      }
    };
  };
  const showBanner = () => {
    if (!banner) return;
    leaving == null ? void 0 : leaving();
    banner.hidden = false;
    bannerSuspended = false;
    banner.setAttribute("aria-modal", String(isModal()));
    lock();
    showReopen(false);
    if (typeof ResizeObserver !== "undefined" && !resize) {
      resize = new ResizeObserver(setPadding);
      resize.observe(banner);
    }
    setPadding();
    if (config.autoFocus !== false && !banner.contains(doc.activeElement)) {
      bannerOpener = doc.activeElement;
      if (!banner.hasAttribute("tabindex")) banner.setAttribute("tabindex", "-1");
      banner.focus({ preventScroll: true });
    }
  };
  const hideBanner = () => {
    const b = banner;
    if (b && !leaving) {
      if (b.classList.contains("lc-banner") && isShown(b) && motion()) {
        b.setAttribute("data-lc-leaving", "");
        b.setAttribute("inert", "");
        const finish = (hide) => {
          clearTimeout(timer);
          b.removeEventListener("animationend", onEnd);
          b.removeAttribute("data-lc-leaving");
          b.removeAttribute("inert");
          leaving = null;
          if (hide) b.hidden = true;
        };
        const onEnd = (e) => e.target === b && finish(true);
        b.addEventListener("animationend", onEnd);
        const ms = parseFloat(getComputedStyle(b).animationDuration) * 1e3;
        const timer = setTimeout(() => finish(true), (Number.isFinite(ms) ? ms : 0) + 100);
        leaving = () => finish(false);
      } else b.hidden = true;
    }
    resize == null ? void 0 : resize.disconnect();
    resize = null;
    doc.documentElement.style.scrollPaddingBottom = scrollPadding;
    if (!bannerSuspended) unlock == null ? void 0 : unlock();
  };
  const boxes = () => {
    const root = prefs ?? banner;
    return root ? Array.from(root.querySelectorAll('input[type="checkbox"][data-legal-category]')) : [];
  };
  const syncBoxes = () => {
    for (const b of boxes()) {
      const c = b.getAttribute("data-legal-category");
      if (c === "necessary") {
        b.checked = true;
        b.disabled = true;
      } else b.checked = !!state && isCategory(c) && state.categories[c];
    }
  };
  const bannerTrap = (e) => {
    if (!isModal() || !banner || leaving || !isShown(banner) || e.key !== "Tab") return;
    const f = focusables(banner);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    const inside = banner.contains(doc.activeElement);
    if (!inside || e.shiftKey && (doc.activeElement === first || doc.activeElement === banner)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    } else if (!e.shiftKey && doc.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  const trap = (e) => {
    if (!prefsOpen) return bannerTrap(e);
    if (!prefs) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closePrefs();
    } else if (e.key === "Tab" && !(prefs instanceof HTMLDialogElement)) {
      const f = focusables(prefs);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && (doc.activeElement === first || !prefs.contains(doc.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && doc.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  const openPrefs = (from) => {
    if (!prefs) {
      showBanner();
      return;
    }
    syncBoxes();
    if (!prefsOpen) opener = from instanceof HTMLElement ? from : doc.activeElement;
    prefsOpen = true;
    if (banner && isShown(banner) && !state) {
      leaving == null ? void 0 : leaving();
      bannerSuspended = true;
      banner.hidden = true;
    }
    if (prefs instanceof HTMLDialogElement) {
      if (!prefs.open) prefs.showModal();
    } else prefs.hidden = false;
    const target = prefs.querySelector("[data-lc-focus]") ?? focusables(prefs)[0];
    target == null ? void 0 : target.focus();
  };
  const afterPrefsClosed = (restoreFocus) => {
    if (!prefsOpen) return;
    prefsOpen = false;
    if (!(prefs instanceof HTMLDialogElement) && prefs) prefs.hidden = true;
    if (!restoreFocus) return;
    if (bannerSuspended && banner) {
      showBanner();
      opener = null;
      banner.focus({ preventScroll: true });
      return;
    }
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
    if (prefs instanceof HTMLDialogElement && prefs.open) prefs.close();
    afterPrefsClosed(restoreFocus);
  };
  const sendRecord = (st) => {
    const target = config.record;
    if (!target || target === "none") return;
    const rec = { id: st.id, at: st.at, policy: st.policy, v: st.v, categories: { ...st.categories }, userAgent: navigator.userAgent, url: location.origin + location.pathname };
    try {
      if (typeof target === "function") {
        target(rec);
        return;
      }
      const body = JSON.stringify(rec);
      let sent = false;
      try {
        sent = typeof navigator.sendBeacon === "function" && navigator.sendBeacon(target, new Blob([body], { type: "application/json" }));
      } catch {
      }
      if (!sent) fetch(target, { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true, credentials: "omit" }).catch((e) => console.error("[sitoanorma] registro non raggiungibile", e));
    } catch (e) {
      console.error("[sitoanorma] registro", e);
    }
  };
  const emitConsent = (st) => {
    var _a2;
    doc.dispatchEvent(new CustomEvent("legal:consent", { detail: st }));
    try {
      (_a2 = config.onConsent) == null ? void 0 : _a2.call(config, st);
    } catch (e) {
      console.error(e);
    }
  };
  const choose = (cats, keepFocus = false) => {
    const prev = state;
    const next = createState(cats, policy2);
    state = next;
    persist(next);
    const lost = revoked(prev == null ? void 0 : prev.categories, next.categories);
    clearCookies(CATEGORIES.filter((c) => !next.categories[c]));
    const restore = keepFocus ? null : opener ?? bannerOpener;
    closePrefs(false);
    bannerSuspended = false;
    hideBanner();
    unlock == null ? void 0 : unlock();
    showReopen(true);
    if (gcm) consentUpdate(w, next.categories);
    blocker == null ? void 0 : blocker.scan();
    if (status) {
      status.textContent = "";
      setTimeout(() => status && (status.textContent = t.saved), 50);
    }
    sendRecord(next);
    emitConsent(next);
    if (restore instanceof HTMLElement && restore !== doc.body && isShown(restore)) restore.focus();
    else if (!keepFocus && doc.body && (!doc.activeElement || doc.activeElement === doc.body || (prefs == null ? void 0 : prefs.contains(doc.activeElement)) || (banner == null ? void 0 : banner.contains(doc.activeElement)))) {
      const anchor = h("span", { tabindex: "-1" });
      doc.body.prepend(anchor);
      anchor.focus({ preventScroll: true });
      anchor.remove();
    }
    opener = null;
    bannerOpener = null;
    if (lost.length && reloadOnRevoke) setTimeout(() => location.reload(), 0);
    return next;
  };
  const onClick = (e) => {
    var _a2, _b;
    const target = ((_a2 = e.composedPath) == null ? void 0 : _a2.call(e)[0]) ?? e.target;
    const el = (_b = target == null ? void 0 : target.closest) == null ? void 0 : _b.call(target, "[data-legal-action],[data-lc-dismiss]");
    if (!el) return;
    if (el.hasAttribute("data-lc-dismiss")) {
      e.preventDefault();
      closePrefs();
      return;
    }
    const action = el.getAttribute("data-legal-action");
    if (!action) return;
    e.preventDefault();
    switch (action) {
      case "accept": {
        const named = categoriesOf(el);
        const only = named.filter(isCategory);
        if (named.length && !only.length) {
          console.warn(`[sitoanorma] categoria sconosciuta: "${named.join(" ")}". Valgono preferences, analytics e marketing.`);
          openPrefs(el);
        } else if (only.length) {
          const cur = state ? { ...state.categories } : {};
          for (const c of only) cur[c] = true;
          choose(cur, !!el.closest(".lc-ph"));
        } else choose(allOf(true));
        break;
      }
      case "reject":
      case "close":
        choose(NONE);
        break;
      case "save": {
        const cur = {};
        for (const b of boxes()) {
          const c = b.getAttribute("data-legal-category");
          if (isCategory(c)) cur[c] = b.checked;
        }
        choose(cur);
        break;
      }
      case "settings":
      case "reopen":
        openPrefs(el);
        break;
    }
  };
  const setup = () => {
    const existing = pageDeclaration();
    services = config.services ? buildDeclaration(config.services).services : (existing == null ? void 0 : existing.services) ?? [];
    if (config.services && !existing) {
      const updated = configPolicy;
      doc.head.append(h("script", { type: "application/json", "data-legal": "cookie-declaration" }, [declarationJson(buildDeclaration(config.services, updated))]));
    }
    if (!configPolicy && (existing == null ? void 0 : existing.updated) && existing.updated !== policy2) {
      policy2 = existing.updated;
      const before = state;
      state = valid(readStored());
      if (gcm && (state || before)) consentUpdate(w, normalizeCategories(state == null ? void 0 : state.categories));
    }
    if (state) clearCookies(CATEGORIES.filter((c) => !state.categories[c]));
    if (!policy2) console.warn("[sitoanorma] manca policyVersion: senza versione la scelta non viene richiesta quando cambia la cookie policy.");
    if (!config.cookiePolicyUrl && config.render !== "never") console.warn("[sitoanorma] manca cookiePolicyUrl: il primo livello deve avere il link alla cookie policy.");
    if (!doc.querySelector('meta[name="legal-standard"]')) doc.head.append(h("meta", { name: "legal-standard", content: STANDARD_VERSION }));
    const theme = config.theme ?? "auto";
    ui = {
      t,
      categories: shownCategories(),
      services,
      cookiePolicyUrl: safeHref(config.cookiePolicyUrl),
      privacyPolicyUrl: safeHref(config.privacyPolicyUrl),
      brand: config.brand ?? "none",
      brandName: config.brandName !== false,
      credit: config.credit !== false,
      look: config.look === "neutral" ? "neutral" : "sitoanorma",
      theme: theme === "class" ? classTheme() : theme,
      maxAgeMonths
    };
    if (config.injectCss !== false && !doc.querySelector("style[data-lc-style]")) {
      style = h("style", { "data-lc-style": "" }, [styles_default]);
      const nonce = config.nonce ?? scriptNonce;
      if (nonce) style.nonce = nonce;
      doc.head.prepend(style);
    }
    findMarkup();
    const draw = config.render !== "never";
    if (!banner && draw) {
      banner = renderBanner(ui);
      drawn.add(banner);
      doc.body.prepend(banner);
    }
    if (!prefs && draw) {
      prefs = renderPrefs(ui);
      drawn.add(prefs);
      doc.body.append(prefs);
    }
    wirePrefs();
    const ro = reopenSettings(config);
    if (ro && draw && !nothingToAsk()) {
      reopen = renderReopen(ui, ro.position, ro.label);
      drawn.add(reopen);
      doc.body.prepend(reopen);
      if (config.reopenHidden) {
        const check = throttle(updateReopen, 150);
        w.addEventListener("scroll", check, { passive: true });
        w.addEventListener("resize", check, { passive: true });
      }
    }
    if (theme === "class" && typeof MutationObserver !== "undefined") {
      const mo = new MutationObserver(applyTheme);
      mo.observe(doc.documentElement, { attributes: true });
      if (doc.body) mo.observe(doc.body, { attributes: true });
    }
    status = renderStatus();
    drawn.add(status);
    doc.body.append(status);
    doc.addEventListener("click", onClick);
    doc.addEventListener("keydown", trap);
    const name = (el) => {
      var _a2;
      const id = el.getAttribute("data-legal-service");
      return ((_a2 = services.find((s) => s.id === id)) == null ? void 0 : _a2.name) ?? (id ? id.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()) : el.getAttribute("title") || "terze parti");
    };
    blocker = new Blocker(doc, granted, (iframe, cats) => {
      if (!iframe.title) iframe.title = name(iframe);
      return renderPlaceholder(ui, iframe, cats, name(iframe));
    });
    blocker.scan();
    blocker.observe(afterMutation);
    if (state || nothingToAsk()) {
      if (banner) banner.hidden = true;
      showReopen(!!state);
    } else showBanner();
    const loaded = state;
    if (loaded && config.emitOnLoad) emitConsent({ ...loaded, categories: { ...loaded.categories } });
    queueMicrotask(() => doc.dispatchEvent(new CustomEvent("legal:ready", { detail: api.get() })));
    w.addEventListener("storage", (e) => (e.key === STORAGE_KEY || e.key === null) && follow());
    w.addEventListener("pageshow", (e) => e.persisted && follow());
  };
  const follow = () => {
    const next = valid(readStored());
    if ((next == null ? void 0 : next.id) === (state == null ? void 0 : state.id) && (next == null ? void 0 : next.at) === (state == null ? void 0 : state.at)) return;
    if (!next && !storageWorks()) return;
    state = next;
    const cats = normalizeCategories(next == null ? void 0 : next.categories);
    if (gcm) consentUpdate(w, cats);
    clearCookies(CATEGORIES.filter((c) => !cats[c]));
    blocker == null ? void 0 : blocker.scan();
    if (next) {
      closePrefs(false);
      bannerSuspended = false;
      hideBanner();
      showReopen(true);
      emitConsent({ ...next, categories: { ...next.categories } });
    } else {
      if (!nothingToAsk()) showBanner();
      doc.dispatchEvent(new CustomEvent("legal:ready", { detail: null }));
    }
  };
  const storageWorks = () => {
    try {
      w.localStorage.setItem("lc-t", "1");
      w.localStorage.removeItem("lc-t");
      return true;
    } catch {
      return false;
    }
  };
  const findMarkup = () => {
    banner = doc.querySelector('[data-legal="cookie-banner"]');
    prefs = doc.querySelector('[data-legal="cookie-preferences"]');
  };
  const wired = /* @__PURE__ */ new WeakSet();
  const wirePrefs = () => {
    const d = prefs;
    if (!(d instanceof HTMLDialogElement) || wired.has(d)) return;
    wired.add(d);
    d.addEventListener("close", () => d === prefs && !d.open && afterPrefsClosed(true));
  };
  let href = location.href;
  let mounts = [];
  const afterMutation = () => {
    if (!ui || !doc.body || !doc.head) return;
    const moved = location.href !== href;
    href = location.href;
    const own = [banner, prefs, reopen, status].filter((el) => !!el);
    const lost = own.some((el) => !el.isConnected);
    if (style && !style.isConnected) doc.head.prepend(style);
    if (lost) {
      const now = Date.now();
      mounts = mounts.filter((x) => now - x < 1e3);
      if (mounts.length >= 10) return;
      mounts.push(now);
      const wasOpen = !!banner && !banner.hidden && !leaving;
      if (prefsOpen) {
        prefsOpen = false;
        if (prefs instanceof HTMLDialogElement) prefs.removeAttribute("open");
        else if (prefs) prefs.hidden = true;
      }
      doc.querySelectorAll('.lc-banner,.lc-prefs,.lc-reopen,.lc-sr[role="status"]').forEach((el) => !drawn.has(el) && el.classList.contains("lc") && el.remove());
      blocker == null ? void 0 : blocker.dropCopies();
      for (const el of own) if (drawn.has(el) && !el.isConnected) el === prefs || el === status ? doc.body.append(el) : doc.body.prepend(el);
      const ownBanner = banner && drawn.has(banner) ? banner : null;
      const ownPrefs = prefs && drawn.has(prefs) ? prefs : null;
      findMarkup();
      banner = ownBanner ?? banner;
      prefs = ownPrefs ?? prefs;
      wirePrefs();
      if (unlock && doc.documentElement.style.overflow !== "hidden") unlock = null;
      if (state || nothingToAsk()) {
        if (banner) banner.hidden = true;
        unlock == null ? void 0 : unlock();
      } else if (wasOpen || bannerSuspended || banner && !banner.hidden) showBanner();
    } else if (moved && banner && isShown(banner)) {
      banner.setAttribute("aria-modal", String(isModal()));
      if (isModal()) lock();
      else unlock == null ? void 0 : unlock();
    }
  };
  const api = {
    __lc: true,
    version: VERSION,
    get: () => state ? { ...state, categories: { ...state.categories } } : null,
    set: (cats) => choose({ ...state ? state.categories : {}, ...normalizePartial(cats) }),
    reset: () => {
      const prev = state;
      state = null;
      persist(null);
      if (prev) clearCookies(CATEGORIES.filter((c) => c !== "necessary"));
      if (prev && revoked(prev.categories, normalizeCategories({})).length && reloadOnRevoke) {
        location.reload();
        return;
      }
      if (gcm) consentUpdate(w, normalizeCategories({}));
      blocker == null ? void 0 : blocker.scan();
      showBanner();
      if (prev) doc.dispatchEvent(new CustomEvent("legal:ready", { detail: null }));
    },
    open: () => openPrefs(doc.activeElement),
    has: (c) => !!state && !!state.categories[c],
    setReopenHidden: (hidden) => {
      reopenForced = hidden;
      updateReopen();
    }
  };
  w.legalConsent = api;
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", setup, { once: true });
  else setup();
  return api;
}
function normalizePartial(c) {
  const o = {};
  for (const k of CATEGORIES) if (c && typeof c[k] === "boolean") o[k] = c[k];
  return o;
}

// src/esm.ts
function init2(config = {}, scriptNonce) {
  return init(branded(config), scriptNonce);
}
export {
  DICTIONARIES,
  VERSION,
  buildDeclaration,
  consentDefaultSnippet,
  init2 as init,
  parseDeclaration
};
