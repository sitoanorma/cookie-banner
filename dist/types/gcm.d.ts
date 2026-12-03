/** Google Consent Mode v2: segnali default/update. Non sostituisce il blocco degli script (SPEC). */
import type { Categories, GoogleConsentModeOptions } from './types.ts';
export type ConsentSignals = Record<'ad_storage' | 'ad_user_data' | 'ad_personalization' | 'analytics_storage' | 'functionality_storage' | 'personalization_storage' | 'security_storage', 'granted' | 'denied'>;
export declare function signals(c: Categories): ConsentSignals;
/** true se nel dataLayer c'è già un comando ['consent', 'default', …] (array o oggetto arguments). */
export declare function hasConsentDefault(dataLayer: unknown): boolean;
/** Comandi del default: tutto negato tranne security_storage, più le opzioni facoltative. */
export declare function defaultCommands(o?: GoogleConsentModeOptions): unknown[][];
/**
 * Codice JavaScript da mettere inline nell'<head>, prima di ogni tag Google: imposta il default di Consent Mode v2 subito,
 * senza aspettare il banner. Con questo snippet nella pagina il banner non lo invia una seconda volta.
 */
export declare function consentDefaultSnippet(o?: GoogleConsentModeOptions): string;
/** Invia il default, a meno che il sito non l'abbia già impostato (snippet inline). */
export declare function consentDefault(w: Window, o: GoogleConsentModeOptions): boolean;
export declare function consentUpdate(w: Window, c: Categories): void;
