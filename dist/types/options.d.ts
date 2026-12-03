/** Opzioni normalizzate: funzioni pure, senza DOM, provate dai test unitari. */
import type { Category, Config, ReopenPosition } from './types.ts';
export declare const CREDIT_URL = "https://sitoanorma.it/?utm_source=banner&utm_medium=credit";
export declare const CREDIT_URL_PLAIN = "https://sitoanorma.it/";
export declare const DEFAULT_DARK_SELECTOR = "html.dark";
export interface ReopenSettings {
    position: ReopenPosition;
    label: boolean;
}
/** Pulsante di riapertura: null se spento. Predefinito 'bottom-right' solo con brand 'sitoanorma'. */
export declare function reopenSettings(config: Pick<Config, 'reopenButton' | 'brand'>): ReopenSettings | null;
/** Indirizzo del link del credito. */
export declare function creditHref(config: Pick<Config, 'creditUrl' | 'creditUtm'>): string;
/**
 * Categorie da mostrare: quelle di `categories` se indicate, altrimenti quelle usate dai servizi e dagli elementi della
 * pagina. "necessary" c'è sempre. Senza nessuna categoria trovata restano solo i necessari (niente banner).
 */
export declare function pickCategories(configured: Category[] | undefined, used: Iterable<string>): Category[];
/** Host di sviluppo: localhost, 127.0.0.1, ::1 e *.local. */
export declare function isDevHost(hostname: string): boolean;
/** Esegue `fn` al massimo una volta ogni `ms` millisecondi, con un'ultima chiamata alla fine della raffica. */
export declare function throttle(fn: () => void, ms: number, timer?: {
    set: typeof setTimeout;
    clear: typeof clearTimeout;
}): () => void;
