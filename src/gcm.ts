/** Google Consent Mode v2: segnali default/update. Non sostituisce il blocco degli script (SPEC). */
import type { Categories, GoogleConsentModeOptions } from './types.ts';

export type ConsentSignals = Record<
  'ad_storage' | 'ad_user_data' | 'ad_personalization' | 'analytics_storage' | 'functionality_storage' | 'personalization_storage' | 'security_storage',
  'granted' | 'denied'
>;

// TODO(LEGAL-REVIEW): associazione categorie → segnali Google. functionality_storage è legato a "preferences" e non ai necessari,
// per prudenza; security_storage è sempre granted (cookie di sicurezza = tecnici).
export function signals(c: Categories): ConsentSignals {
  const g = (b: boolean) => (b ? 'granted' : 'denied');
  return {
    ad_storage: g(c.marketing),
    ad_user_data: g(c.marketing),
    ad_personalization: g(c.marketing),
    analytics_storage: g(c.analytics),
    functionality_storage: g(c.preferences),
    personalization_storage: g(c.preferences),
    security_storage: 'granted',
  };
}

type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };

/** gtag() della pagina, o uno equivalente: gtag.js legge oggetti `arguments` dal dataLayer, non array. */
function gtag(w: W): (...a: unknown[]) => void {
  if (typeof w.gtag === 'function') return w.gtag;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  return w.gtag;
}

/** true se nel dataLayer c'è già un comando ['consent', 'default', …] (array o oggetto arguments). */
export function hasConsentDefault(dataLayer: unknown): boolean {
  if (!Array.isArray(dataLayer)) return false;
  return dataLayer.some((e) => {
    if (!e || typeof e !== 'object' || typeof (e as { length?: unknown }).length !== 'number') return false;
    const a = e as ArrayLike<unknown>;
    return a[0] === 'consent' && a[1] === 'default';
  });
}

/** Comandi del default: tutto negato tranne security_storage, più le opzioni facoltative. */
export function defaultCommands(o: GoogleConsentModeOptions = {}): unknown[][] {
  const denied = signals({ necessary: true, preferences: false, analytics: false, marketing: false });
  const cmds: unknown[][] = [['consent', 'default', { ...denied, wait_for_update: o.waitForUpdate ?? 500 }]];
  if (o.adsDataRedaction !== false) cmds.push(['set', 'ads_data_redaction', true]);
  if (o.urlPassthrough) cmds.push(['set', 'url_passthrough', true]);
  return cmds;
}

/**
 * Codice JavaScript da mettere inline nell'<head>, prima di ogni tag Google: imposta il default di Consent Mode v2 subito,
 * senza aspettare il banner. Con questo snippet nella pagina il banner non lo invia una seconda volta.
 */
export function consentDefaultSnippet(o: GoogleConsentModeOptions = {}): string {
  const calls = defaultCommands(o).map((c) => `gtag(${c.map((v) => JSON.stringify(v)).join(',')});`);
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}${calls.join('')}`;
}

/** Invia il default, a meno che il sito non l'abbia già impostato (snippet inline). */
export function consentDefault(w: Window, o: GoogleConsentModeOptions): boolean {
  if (hasConsentDefault((w as W).dataLayer)) return false;
  const g = gtag(w as W);
  for (const c of defaultCommands(o)) g(...c);
  return true;
}

export function consentUpdate(w: Window, c: Categories): void {
  gtag(w as W)('consent', 'update', signals(c));
}
