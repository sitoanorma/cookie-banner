/**
 * Build per <script src="cookie-banner.neutral.min.js">: parte da sola con window.legalConsentConfig o con
 * <script type="application/json" id="legal-consent-config">. window.legalConsentConfig = false la ferma.
 */
import { init, VERSION } from './consent.ts';
import type { Config } from './types.ts';

const nonce = (document.currentScript as HTMLScriptElement | null)?.nonce || undefined;

function readConfig(): Config | false {
  const w = window.legalConsentConfig ?? window.sitoanormaCookieConfig;
  if (w === false) return false;
  if (w) return w;
  const el = document.getElementById('legal-consent-config');
  if (el?.textContent) {
    try {
      const c: unknown = JSON.parse(el.textContent);
      return c === false ? false : c && typeof c === 'object' ? (c as Config) : {};
    } catch {
      console.error('[sitoanorma] JSON di configurazione non valido in #legal-consent-config');
    }
  }
  return {};
}

/** Avvio comune alle build IIFE: `defaults` sono i valori della build, la configurazione del sito vince; `finalize` fissa ciò che il sito non può cambiare. */
export function boot(defaults: Config = {}, finalize: (c: Config) => Config = (c) => c): void {
  const start = (c?: Config) => init(finalize({ ...defaults, ...c }), nonce);
  (window as unknown as { LegalConsent: unknown }).LegalConsent = { init: start, version: VERSION };
  const cfg = readConfig();
  if (cfg) start(cfg);
}
