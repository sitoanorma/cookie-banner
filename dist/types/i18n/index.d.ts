/** Dizionari: italiano predefinito, inglese pronto. Per una nuova lingua basta un file come it.ts e una voce qui. */
import type { Config, Texts } from '../types.ts';
export declare const DICTIONARIES: Record<string, Texts>;
export declare function pickLang(lang: string | undefined, docLang: string | undefined): string;
export declare function getTexts(lang: string, overrides?: Config['texts']): Texts;
/** Sostituisce {nome} con i valori; i segnaposto sconosciuti restano come sono. */
export declare function format(s: string, vars: Record<string, string>): string;
/** "a, b e c" */
export declare function joinList(items: string[], and: string): string;
