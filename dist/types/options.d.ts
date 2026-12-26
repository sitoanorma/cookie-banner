/** Opzioni normalizzate: funzioni pure, senza DOM, provate dai test unitari. */
import type { Category, Config, ReopenPosition } from './types.ts';
export declare const DEFAULT_DARK_SELECTOR = "html.dark";
export interface ReopenSettings {
    position: ReopenPosition;
    label: boolean;
}
/** Pulsante di riapertura: null se spento. Solo logo/icona salvo label: true. Predefinito 'bottom-right' solo con brand 'sitoanorma'. */
export declare function reopenSettings(config: Pick<Config, 'reopenButton' | 'brand'>): ReopenSettings | null;
/**
 * Categorie da mostrare: quelle di `categories` se indicate, altrimenti quelle usate dai servizi e dagli elementi della
 * pagina. "necessary" c'è sempre. Senza nessuna categoria trovata restano solo i necessari (niente banner).
 */
export declare function pickCategories(configured: Category[] | undefined, used: Iterable<string>): Category[];
/**
 * Durata della scelta: le linee guida cookie del Garante (10 giugno 2021, parr. 6.2 e 7.1) chiedono di non riproporre il
 * banner prima di 6 mesi, salvo cambi delle condizioni o cookie cancellati. Sotto i 6 mesi solo un avviso (la scelta resta
 * del titolare); oltre i 12 un tetto, perché una scelta che non si rinnova mai non è più un consenso attuale.
 */
export declare const MIN_SUGGESTED_MONTHS = 6;
export declare const MAX_MONTHS = 12;
/** Durata della scelta in mesi interi, da 1 a 12; 6 se manca o non è un numero positivo. Accetta anche un numero scritto come testo. */
export declare function monthsOf(v: unknown): number;
/** Avviso per la console su `maxAgeMonths`, null se il valore va bene o manca. */
export declare function monthsNotice(v: unknown): string | null;
/** true se `url` porta alla pagina aperta (stesso percorso, senza contare lo slash finale e i parametri). */
export declare function samePage(current: string, url: string | undefined): boolean;
/** Host di sviluppo: localhost, 127.0.0.1, ::1 e *.local. */
export declare function isDevHost(hostname: string): boolean;
/** Esegue `fn` al massimo una volta ogni `ms` millisecondi, con un'ultima chiamata alla fine della raffica. */
export declare function throttle(fn: () => void, ms: number, timer?: {
    set: typeof setTimeout;
    clear: typeof clearTimeout;
}): () => void;
