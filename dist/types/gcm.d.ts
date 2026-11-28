/** Google Consent Mode v2: segnali default/update. Non sostituisce il blocco degli script (SPEC). */
import type { Categories, GoogleConsentModeOptions } from './types.ts';
export type ConsentSignals = Record<'ad_storage' | 'ad_user_data' | 'ad_personalization' | 'analytics_storage' | 'functionality_storage' | 'personalization_storage' | 'security_storage', 'granted' | 'denied'>;
export declare function signals(c: Categories): ConsentSignals;
export declare function consentDefault(w: Window, o: GoogleConsentModeOptions): void;
export declare function consentUpdate(w: Window, c: Categories): void;
