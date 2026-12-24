/**
 * Blocco degli script e degli embed marcati con data-legal-category.
 *
 * Il blocco vero lo fa il markup: un <script type="text/plain"> non viene mai eseguito e un <iframe> senza src non carica
 * niente. Questo modulo li attiva solo dopo il consenso alla loro categoria (tutte, se l'attributo ne elenca più d'una).
 */
export declare const BLOCKED_SELECTOR = "script[type=\"text/plain\"][data-legal-category],iframe[data-legal-category],[data-legal-src][data-legal-category]:not(script):not(iframe):not(button):not(input)";
export declare const categoriesOf: (el: Element) => string[];
export type Granted = (categories: string[]) => boolean;
export type PlaceholderFactory = (iframe: HTMLIFrameElement, categories: string[]) => HTMLElement;
export declare class Blocker {
    private queue;
    private placeholders;
    private observer;
    private refused;
    private late;
    private doc;
    private granted;
    private placeholder;
    constructor(doc: Document, granted: Granted, placeholder: PlaceholderFactory);
    /** Attiva quello che ora è consentito e mette i segnaposto sugli iframe ancora bloccati. */
    scan(root?: ParentNode): void;
    /** Osserva gli elementi aggiunti dopo (pagine dinamiche). */
    observe(after?: () => void): void;
    /** Toglie i segnaposto degli iframe che la pagina ha rimosso. */
    private sweep;
    /** Toglie i segnaposto copiati insieme alla pagina (cache di Turbo) che non appartengono a nessun iframe seguito. */
    dropCopies(): void;
    private process;
    private block;
    private activate;
    /** Revoca senza ricaricare la pagina: l'embed torna vuoto con il segnaposto (gli script già eseguiti non si possono fermare). */
    private deactivate;
}
