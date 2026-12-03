/** Il banner: stato, comandi data-legal-action, preferenze, blocco, API window.legalConsent ed evento legal:consent. */
import type { Config, LegalConsentApi } from './types.ts';
export declare const VERSION = "0.19.0";
declare global {
    interface Window {
        legalConsent?: LegalConsentApi & {
            __lc?: true;
        };
        legalConsentConfig?: Config | false;
        /** Alias di legalConsentConfig, letto solo se quello manca. */
        sitoanormaCookieConfig?: Config | false;
    }
}
/** Avvia il banner. Una sola volta per pagina: le chiamate successive restituiscono la stessa API. */
export declare function init(config?: Config, scriptNonce?: string): LegalConsentApi;
