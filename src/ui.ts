/** Banner, preferenze, pulsante «Preferenze cookie» e segnaposto, disegnati dalla configurazione con gli attributi dello standard. */
import type { Category, Service, Texts } from './types.ts';
import { ICON_CLOSE, ICON_COOKIE, h, icon, logo, safeHref, uid } from './dom.ts';
import { byCategory } from './declaration.ts';
import { format, joinList } from './i18n/index.ts';

export interface UiContext {
  t: Texts;
  categories: Category[];
  services: Service[];
  cookiePolicyUrl?: string;
  privacyPolicyUrl?: string;
  /** Tema applicato come data-lc-theme ('auto' = nessun attributo, segue prefers-color-scheme). */
  theme: 'auto' | 'light' | 'dark';
  maxAgeMonths: number;
  brand: 'none' | 'sitoanorma' | 'reopen';
  /** Aspetto: 'neutral' diventa data-lc-look="neutral"; 'sitoanorma' è l'aspetto del CSS senza attributo. */
  look: 'sitoanorma' | 'neutral';
  brandName: boolean;
  /** Link «SitoANorma.it» in fondo alle preferenze. */
  credit: boolean;
}

export const BRAND_NAME = 'SitoANorma';
export const CREDIT_TEXT = 'SitoANorma.it';
export const CREDIT_URL = 'https://sitoanorma.it/?utm_source=banner&utm_medium=referral';

const themed = <E extends HTMLElement>(ctx: UiContext, el: E): E => {
  if (ctx.theme !== 'auto') el.setAttribute('data-lc-theme', ctx.theme);
  if (ctx.brand !== 'none') el.setAttribute('data-lc-brand', ctx.brand);
  if (ctx.look === 'neutral') el.setAttribute('data-lc-look', 'neutral');
  return el;
};

/** Intestazione: logo e riga «SitoANorma» (solo con il brand) sopra il titolo; il titolo resta l'unico nome del dialog. */
function header(ctx: UiContext, title: HTMLElement): HTMLDivElement {
  const brand = ctx.brand === 'sitoanorma';
  const name = brand && ctx.brandName;
  return h('div', { class: name ? 'lc-head lc-head-2' : 'lc-head' }, [
    brand ? logo(40) : null,
    h('div', { class: 'lc-head-text' }, [name ? h('span', { class: 'lc-brand-name' }, [BRAND_NAME]) : null, title]),
  ]);
}

const closeButton = (label: string, attrs: Record<string, string>) =>
  h('button', { type: 'button', class: 'lc-x', 'aria-label': label, title: label, ...attrs }, [icon(ICON_CLOSE)]);

const btn = (action: string, label: string, alt = false, extra: Record<string, string> = {}) =>
  h('button', { type: 'button', class: alt ? 'lc-btn lc-btn-alt' : 'lc-btn lc-btn-main', 'data-legal-action': action, ...extra }, [label]);

/** Testo con {cookiePolicy} sostituito dal link (data-legal="cookie-policy"). */
function description(ctx: UiContext, id: string): HTMLParagraphElement {
  const { t } = ctx;
  const purposes = joinList(ctx.categories.filter((c) => c !== 'necessary').map((c) => t.purposes[c]).filter(Boolean), t.and);
  const text = format(t.description, { purposes });
  const parts = text.split('{cookiePolicy}');
  const p = h('p', { id, class: 'lc-desc' });
  parts.forEach((part, i) => {
    if (i > 0) {
      p.append(ctx.cookiePolicyUrl ? h('a', { href: ctx.cookiePolicyUrl, 'data-legal': 'cookie-policy' }, [t.cookiePolicyLink]) : t.cookiePolicyLink);
    }
    p.append(part);
  });
  return p;
}

export function renderBanner(ctx: UiContext): HTMLElement {
  const { t } = ctx;
  const title = uid('title');
  const desc = uid('desc');
  return themed(
    ctx,
    h(
      'div',
      { class: 'lc lc-banner', 'data-legal': 'cookie-banner', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': title, 'aria-describedby': desc, tabindex: '-1', hidden: true },
      [
        header(ctx, h('h2', { id: title, class: 'lc-title' }, [t.title])),
        description(ctx, desc),
        ctx.privacyPolicyUrl ? h('p', { class: 'lc-links' }, [h('a', { href: ctx.privacyPolicyUrl, 'data-legal': 'privacy-policy' }, [t.privacyLink])]) : null,
        // Garante 2021: «Rifiuta» con la stessa evidenza di «Accetta» (stessa classe, stessa dimensione, stesso livello).
        // TODO(LEGAL-REVIEW): «Personalizza» ha uno stile secondario (contorno): le linee guida chiedono pari evidenza solo tra
        // accettazione e rifiuto.
        h('div', { class: 'lc-actions' }, [btn('reject', t.reject), btn('accept', t.accept), btn('settings', t.settings, true, { 'aria-haspopup': 'dialog' })]),
        // La X chiude senza consenso: equivale a «Rifiuta» (SPEC, azione close).
        closeButton(t.close, { 'data-legal-action': 'close' }),
      ],
    ),
  );
}

function serviceItem(ctx: UiContext, s: Service): HTMLLIElement {
  const { t } = ctx;
  const rows: [string, string | undefined][] = [
    [t.provider, s.provider],
    [t.purpose, s.purpose],
    [t.country, s.country],
    [t.transfer, s.transfer],
  ];
  const dl = h('dl', { class: 'lc-dl' });
  for (const [k, v] of rows) if (v) dl.append(h('dt', {}, [k]), h('dd', {}, [v]));
  const policy = safeHref(s.policy);
  // La colonna «Tipo» compare solo se almeno una voce lo indica; senza tipo la voce è un cookie.
  const typed = !!s.cookies?.some((c) => c.type);
  const cookies = s.cookies?.length
    ? h('table', { class: 'lc-table' }, [
        h('caption', { class: 'lc-sr' }, [`${t.cookieName}: ${s.name}`]),
        h('thead', {}, [h('tr', {}, [h('th', { scope: 'col' }, [t.cookieName]), typed ? h('th', { scope: 'col' }, [t.cookieType]) : null, h('th', { scope: 'col' }, [t.cookieDuration])])]),
        h('tbody', {}, s.cookies.map((c) => h('tr', {}, [h('td', {}, [h('code', {}, [c.name])]), typed ? h('td', {}, [t.storageTypes[c.type ?? 'cookie']]) : null, h('td', {}, [c.duration])]))),
      ])
    : null;
  return h('li', { class: 'lc-svc', 'data-legal-service': s.id }, [
    h('p', { class: 'lc-svc-name' }, [s.name]),
    dl.childNodes.length ? dl : null,
    cookies,
    policy ? h('p', {}, [h('a', { href: policy, rel: 'noopener', target: '_blank' }, [t.providerPolicy, h('span', { class: 'lc-sr' }, [` ${s.name} ${t.newWindow}`])])]) : null,
  ]);
}

export function renderPrefs(ctx: UiContext): HTMLDialogElement {
  const { t } = ctx;
  const title = uid('ptitle');
  const desc = uid('pdesc');
  const services = byCategory(ctx.services);
  const self: Service = {
    id: 'legal-consent',
    name: t.selfName,
    category: 'necessary',
    purpose: t.selfPurpose,
    cookies: [
      { name: 'legal_consent', duration: format(t.months, { n: String(ctx.maxAgeMonths) }), type: 'cookie' },
      { name: 'legal-consent', duration: format(t.months, { n: String(ctx.maxAgeMonths) }), type: 'localStorage' },
    ],
  };
  const list = h('ul', { class: 'lc-cats' });
  for (const c of ctx.categories) {
    const id = uid(`c-${c}`);
    const d = uid(`d-${c}`);
    const svcs = c === 'necessary' ? [self, ...services.necessary] : services[c];
    const necessary = c === 'necessary';
    list.append(
      h('li', { class: 'lc-cat' }, [
        h('div', { class: 'lc-cat-head' }, [
          // Mai già spuntate, tranne "necessary" (spuntata e disabilitata): SPEC e Garante 2021.
          h('input', { type: 'checkbox', id, 'data-legal-category': c, 'aria-describedby': d, checked: necessary, disabled: necessary }),
          h('label', { for: id, class: 'lc-cat-label' }, [t.categories[c].label]),
          necessary ? h('span', { class: 'lc-badge' }, [t.alwaysOn]) : null,
        ]),
        h('p', { id: d, class: 'lc-cat-desc' }, [t.categories[c].description]),
        h('details', { class: 'lc-details' }, [
          h('summary', {}, [`${t.services} (${svcs.length === 1 ? t.serviceCountOne : format(t.serviceCount, { n: String(svcs.length) })})`]),
          svcs.length ? h('ul', { class: 'lc-svcs' }, svcs.map((s) => serviceItem(ctx, s))) : h('p', {}, [t.noServices]),
        ]),
      ]),
    );
  }
  const descP = h('p', { id: desc }, [t.prefsDescription]);
  if (ctx.cookiePolicyUrl) descP.append(' ', h('a', { href: ctx.cookiePolicyUrl, 'data-legal': 'cookie-policy' }, [t.cookiePolicyLink.charAt(0).toUpperCase() + t.cookiePolicyLink.slice(1)]));
  return themed(
    ctx,
    h('dialog', { class: 'lc lc-prefs', 'data-legal': 'cookie-preferences', 'aria-labelledby': title, 'aria-describedby': desc }, [
      h('div', { class: 'lc-p-head' }, [header(ctx, h('h2', { id: title, class: 'lc-title', tabindex: '-1', 'data-lc-focus': '' }, [t.prefsTitle])), closeButton(t.prefsClose, { 'data-lc-dismiss': '' })]),
      h('div', { class: 'lc-p-body' }, [descP, list]),
      h('div', { class: 'lc-p-foot' }, [
        h('div', { class: 'lc-actions' }, [btn('reject', t.reject), btn('accept', t.accept), btn('save', t.save)]),
        ctx.credit
          ? h('p', { class: 'lc-credit' }, [h('a', { href: CREDIT_URL, rel: 'nofollow noopener', target: '_blank' }, [CREDIT_TEXT])])
          : null,
      ]),
    ]),
  );
}

export function renderReopen(ctx: UiContext, position: string, label = true): HTMLButtonElement {
  const t = ctx.t.reopen;
  return themed(
    ctx,
    h(
      'button',
      { type: 'button', class: ['lc lc-reopen', ctx.brand !== 'none' ? 'lc-reopen-logo' : '', label ? '' : 'lc-reopen-icon'].filter(Boolean).join(' '), 'data-legal-action': 'reopen', 'data-lc-pos': position, 'aria-haspopup': 'dialog', title: label ? null : t, hidden: true },
      [ctx.brand !== 'none' ? logo(32) : icon(ICON_COOKIE), h('span', { class: label ? null : 'lc-sr' }, [t])],
    ),
  );
}

export function renderStatus(): HTMLElement {
  return h('div', { class: 'lc lc-sr', role: 'status', 'aria-live': 'polite' });
}

/** Segnaposto accessibile al posto di un iframe bloccato, con il comando per accettare solo quella categoria. */
export function renderPlaceholder(ctx: UiContext, iframe: HTMLIFrameElement, cats: string[], serviceName: string): HTMLElement {
  const { t } = ctx;
  const known = cats.filter((c): c is Category => c in t.categories);
  const category = joinList(known.map((c) => t.categories[c].label), t.and) || cats.join(', ');
  const ph = themed(
    ctx,
    h('div', { class: 'lc lc-ph', role: 'group', 'aria-label': format(t.placeholderLabel, { service: serviceName }), 'data-legal-placeholder': iframe.getAttribute('data-legal-service') || '' }, [
      h('p', {}, [format(t.placeholder, { service: serviceName, category })]),
      h('div', { class: 'lc-actions' }, [
        btn('accept', format(t.placeholderAccept, { category }), false, { 'data-legal-category': cats.join(' ') }),
        btn('settings', t.reopen, true, { 'aria-haspopup': 'dialog' }),
      ]),
    ]),
  );
  const w = iframe.getAttribute('width');
  const hgt = iframe.getAttribute('height');
  if (w) ph.style.width = /^\d+$/.test(w) ? `${w}px` : w;
  if (w && hgt && /^\d+$/.test(w) && /^\d+$/.test(hgt)) ph.style.aspectRatio = `${w} / ${hgt}`;
  else if (hgt) ph.style.minHeight = /^\d+$/.test(hgt) ? `${hgt}px` : hgt;
  return ph;
}
