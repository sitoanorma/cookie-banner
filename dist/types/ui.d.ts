/** Banner, preferenze, pulsante «Preferenze cookie» e segnaposto, disegnati dalla configurazione con gli attributi dello standard. */
import type { Category, Service, Texts } from './types.ts';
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
export declare const BRAND_NAME = "SitoANorma";
export declare const CREDIT_TEXT = "SitoANorma.it";
export declare const CREDIT_URL = "https://sitoanorma.it/?utm_source=banner&utm_medium=referral";
export declare function renderBanner(ctx: UiContext): HTMLElement;
export declare function renderPrefs(ctx: UiContext): HTMLDialogElement;
export declare function renderReopen(ctx: UiContext, position: string, label?: boolean): HTMLButtonElement;
export declare function renderStatus(): HTMLElement;
/** Segnaposto accessibile al posto di un iframe bloccato, con il comando per accettare solo quella categoria. */
export declare function renderPlaceholder(ctx: UiContext, iframe: HTMLIFrameElement, cats: string[], serviceName: string): HTMLElement;
