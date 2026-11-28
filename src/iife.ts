/**
 * Build per <script src="legal-consent.min.js">: parte da sola con window.legalConsentConfig o con
 * <script type="application/json" id="legal-consent-config">. window.legalConsentConfig = false la ferma.
 */
import { init, VERSION } from './consent.ts';
import type { Config } from './types.ts';

const nonce = (document.currentScript as HTMLScriptElement | null)?.nonce || undefined;

function readConfig(): Config | false {
  if (window.legalConsentConfig === false) return false;
  if (window.legalConsentConfig) return window.legalConsentConfig;
  const el = document.getElementById('legal-consent-config');
  if (el?.textContent) {
    try {
      return JSON.parse(el.textContent) as Config;
    } catch {
      console.error('[legal-consent] JSON di configurazione non valido in #legal-consent-config');
    }
  }
  return {};
}

(window as unknown as { LegalConsent: unknown }).LegalConsent = { init: (c?: Config) => init(c, nonce), version: VERSION };
const cfg = readConfig();
if (cfg) init(cfg, nonce);
