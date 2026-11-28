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

export function consentDefault(w: Window, o: GoogleConsentModeOptions): void {
  const g = gtag(w as W);
  const denied = signals({ necessary: true, preferences: false, analytics: false, marketing: false });
  g('consent', 'default', { ...denied, wait_for_update: o.waitForUpdate ?? 500 });
  if (o.adsDataRedaction !== false) g('set', 'ads_data_redaction', true);
  if (o.urlPassthrough) g('set', 'url_passthrough', true);
}

export function consentUpdate(w: Window, c: Categories): void {
  gtag(w as W)('consent', 'update', signals(c));
}
