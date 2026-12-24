/** Stato del consenso: lettura, validazione e scrittura (localStorage + cookie di prima parte). Funzioni pure dove possibile. */
import type { Categories, Category, ConsentState } from './types.ts';
export declare const STANDARD_VERSION = "0.1";
export declare const STORAGE_KEY = "legal-consent";
export declare const COOKIE_NAME = "legal_consent";
export declare const CATEGORIES: readonly Category[];
export declare const isCategory: (c: unknown) => c is Category;
/** Solo `true` esplicito vale consenso; "necessary" è sempre true. */
export declare function normalizeCategories(input: unknown): Categories;
/** Legge e valida un JSON di stato; null se mancante o malformato. */
export declare function parseState(raw: string | null | undefined): ConsentState | null;
/** Aggiunge mesi di calendario (31 gen + 1 mese = 28/29 feb). */
export declare function addMonths(d: Date, months: number): Date;
export interface Validity {
    policy: string;
    maxAgeMonths: number;
    now?: Date;
}
/** La scelta vale se la versione della policy è la stessa e non sono passati `maxAgeMonths` mesi. */
export declare function isStillValid(s: ConsentState, o: Validity): boolean;
export declare function randomId(): string;
export declare function createState(categories: Partial<Categories>, policy: string, now?: Date, id?: string): ConsentState;
/** Il più recente dei due (per `at`); serve quando localStorage e cookie non coincidono. */
export declare function newest(a: ConsentState | null, b: ConsentState | null): ConsentState | null;
export interface CookieOptions {
    secure: boolean;
    domain?: string;
    maxAgeMonths: number;
    now?: Date;
}
/** Stringa per document.cookie: prima parte, SameSite=Lax, Secure in https, durata = maxAgeMonths. */
export declare function cookieString(s: ConsentState, o: CookieOptions): string;
export declare function expiredCookieString(name: string, domain?: string): string;
/** Valore di un cookie da document.cookie, già decodificato. */
export declare function readCookie(cookieHeader: string, name: string): string | null;
/** Nomi che corrispondono a uno schema della dichiarazione ("_ga", "_ga_*", "_hjSession*"). Uno schema di soli asterischi non vale. */
export declare function matchNames(names: string[], patterns: string[]): string[];
/** Nomi dei cookie presenti che corrispondono a uno schema, mai quello del consenso. */
export declare function matchCookieNames(cookieHeader: string, patterns: string[]): string[];
/** Domini su cui provare a cancellare un cookie: host senza Domain e ogni dominio padre (".a.b.it", ".b.it"). */
export declare function cookieDomains(host: string): (string | undefined)[];
/** Categorie concesse prima e non più adesso. */
export declare function revoked(prev: Categories | null | undefined, next: Categories): Category[];
