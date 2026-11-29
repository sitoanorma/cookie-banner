/** Banner, preferenze, pulsante «Preferenze cookie» e segnaposto, disegnati dalla configurazione con gli attributi dello standard. */
import type { Category, Service, Texts } from './types.ts';
export interface UiContext {
    t: Texts;
    categories: Category[];
    services: Service[];
    cookiePolicyUrl?: string;
    privacyPolicyUrl?: string;
    credit: boolean;
    theme: 'auto' | 'light' | 'dark';
    maxAgeMonths: number;
    brand: 'none' | 'sitoanorma';
}
export declare const CREDIT_URL = "https://sitoanorma.it/?utm_source=banner&utm_medium=credit";
export declare function renderBanner(ctx: UiContext): HTMLElement;
export declare function renderPrefs(ctx: UiContext): HTMLDialogElement;
export declare function renderReopen(ctx: UiContext, position: string): HTMLButtonElement;
export declare function renderStatus(): HTMLElement;
/** Segnaposto accessibile al posto di un iframe bloccato, con il comando per accettare solo quella categoria. */
export declare function renderPlaceholder(ctx: UiContext, iframe: HTMLIFrameElement, cats: string[], serviceName: string): HTMLElement;
