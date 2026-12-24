/** Piccoli aiuti DOM: niente innerHTML, i testi di configurazione diventano sempre nodi di testo. */
type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | number | boolean | null | undefined>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, children: Child[] = []): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

const SVG = 'http://www.w3.org/2000/svg';

/** Icona decorativa (aria-hidden) da un path 24×24. */
export function icon(d: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', d);
  p.setAttribute('fill', 'currentColor');
  svg.append(p);
  return svg;
}

export const ICON_CLOSE = 'M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 0 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4z';
export const ICON_COOKIE =
  'M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5zm-3.5 7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-7 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2z';

/** Logo SitoANorma: quadrato blu (rx 10) con scudo bianco, decorativo. */
export function logo(size = 32): SVGSVGElement {
  const el = (tag: string, attrs: Record<string, string>) => {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const svg = el('svg', { viewBox: '0 0 48 48', width: String(size), height: String(size), 'aria-hidden': 'true', focusable: 'false', class: 'lc-logo' }) as SVGSVGElement;
  const g = el('g', { fill: 'none', stroke: '#fff', 'stroke-linejoin': 'round', transform: 'translate(6.5 6) scale(.73)' });
  g.append(
    el('path', { d: 'M24 3 6 9.5v13.1C6 33.9 13.7 42.4 24 45c10.3-2.6 18-11.1 18-22.4V9.5L24 3Z', 'stroke-width': '3.5' }),
    el('path', { d: 'm15.5 24.5 6 6 11-12', 'stroke-width': '4', 'stroke-linecap': 'round' }),
  );
  svg.append(el('rect', { width: '48', height: '48', rx: '10', fill: '#1a56db', class: 'lc-logo-bg' }), g);
  return svg;
}

let n = 0;
export const uid = (p: string) => `lc-${p}-${++n}`;

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,iframe,[tabindex]:not([tabindex="-1"])';

export function focusables(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((e) => e.getClientRects().length > 0 && !e.closest('[hidden],[inert]'));
}

/** Indirizzo usabile in un link: percorsi del sito, http(s) e mailto. Un "javascript:" arrivato dalla configurazione si scarta. */
export function safeHref(url: unknown): string | undefined {
  if (typeof url !== 'string' || !url.trim()) return undefined;
  try {
    if (/^(?:https?|mailto|file):$/.test(new URL(url, document.baseURI).protocol)) return url;
  } catch {
    return url; // base non valida (about:blank): un percorso relativo resta com'è, uno schema pericoloso si risolve sempre.
  }
  console.warn('[sitoanorma] indirizzo ignorato, servono http, https o un percorso del sito:', url);
  return undefined;
}

export function isShown(el: Element | null | undefined): el is HTMLElement {
  return !!el && el.isConnected && (el as HTMLElement).getClientRects().length > 0;
}
