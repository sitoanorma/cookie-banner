/** Tipi pubblici del banner (standard data-legal 0.1). */
export type Category = 'necessary' | 'preferences' | 'analytics' | 'marketing';
export type Categories = Record<Category, boolean>;
/** Contenuto di localStorage["legal-consent"] e del cookie legal_consent (SPEC, "Stato del consenso"). */
export interface ConsentState {
    v: string;
    id: string;
    at: string;
    policy: string;
    categories: Categories;
}
/** Dove il servizio salva i dati: cookie (predefinito) o una memoria del browser. */
export type StorageType = 'cookie' | 'localStorage' | 'sessionStorage' | 'indexedDB';
export interface CookieInfo {
    name: string;
    duration: string;
    purpose?: string;
    /** Tipo di memoria; se manca vale 'cookie'. */
    type?: StorageType;
}
/** Una voce della dichiarazione dei servizi (SPEC, "Dichiarazione dei servizi"). */
export interface Service {
    id: string;
    name: string;
    category: Category;
    provider?: string;
    purpose?: string;
    country?: string;
    transfer?: string;
    cookies?: CookieInfo[];
    /** Altro modo di indicare lo spazio nel browser: equivale a una voce di `cookies` con `type`. */
    storage?: {
        type: Exclude<StorageType, 'cookie'>;
        name: string;
        purpose?: string;
    }[];
    policy?: string;
}
export interface Declaration {
    v: string;
    updated?: string;
    services: Service[];
}
export interface CategoryText {
    label: string;
    description: string;
}
export interface Texts {
    title: string;
    /** {purposes} = finalità delle categorie mostrate; {cookiePolicy} = link alla cookie policy. */
    description: string;
    privacyLink: string;
    cookiePolicyLink: string;
    accept: string;
    reject: string;
    settings: string;
    save: string;
    close: string;
    prefsTitle: string;
    prefsDescription: string;
    prefsClose: string;
    alwaysOn: string;
    reopen: string;
    services: string;
    noServices: string;
    provider: string;
    purpose: string;
    country: string;
    transfer: string;
    cookieName: string;
    cookieDuration: string;
    cookieType: string;
    /** {n}: conteggio dei servizi nel sommario di ogni categoria. */
    serviceCount: string;
    serviceCountOne: string;
    providerPolicy: string;
    saved: string;
    selfName: string;
    selfPurpose: string;
    /** {n} */
    months: string;
    newWindow: string;
    /** {service}, {category} */
    placeholder: string;
    placeholderLabel: string;
    placeholderAccept: string;
    and: string;
    categories: Record<Category, CategoryText>;
    purposes: Record<Category, string>;
    storageTypes: Record<StorageType, string>;
}
export type ReopenPosition = 'bottom-left' | 'bottom-right';
export interface ReopenButtonOptions {
    position?: ReopenPosition;
    /** false: solo logo o icona, con il testo per i lettori di schermo e nel title (predefinito true). */
    label?: boolean;
}
export interface GoogleConsentModeOptions {
    /** Millisecondi che i tag Google aspettano un aggiornamento (default 500). */
    waitForUpdate?: number;
    adsDataRedaction?: boolean;
    urlPassthrough?: boolean;
}
export interface Config {
    /** 'it' (predefinita) o 'en'; se manca, la lingua di <html lang>. */
    lang?: string;
    /** Testi da sovrascrivere (anche solo alcuni). */
    texts?: Partial<Omit<Texts, 'categories' | 'purposes' | 'storageTypes'>> & {
        categories?: Partial<Record<Category, Partial<CategoryText>>>;
        purposes?: Partial<Record<Category, string>>;
        storageTypes?: Partial<Record<StorageType, string>>;
    };
    /** Versione della cookie policy: se cambia, la scelta viene richiesta di nuovo. */
    policyVersion?: string;
    cookiePolicyUrl?: string;
    privacyPolicyUrl?: string;
    /** Categorie da mostrare oltre a "necessary"; se manca, quelle usate dai servizi e dalla pagina. */
    categories?: Category[];
    /** Servizi: generano la dichiarazione (cookie-declaration) e i dettagli per categoria. */
    services?: Service[];
    /** 'auto' (predefinito): disegna banner e preferenze se la pagina non li ha già; 'never': usa solo il markup della pagina. */
    render?: 'auto' | 'never';
    /**
     * Pulsante flottante «Preferenze cookie»: posizione, oppure { position, label: true } per mostrare anche la scritta (predefinito: solo logo);
     * false se il sito ha già un suo comando reopen. Predefinito 'bottom-right'.
     */
    reopenButton?: ReopenPosition | false | ReopenButtonOptions;
    /** Nasconde il pulsante di riapertura quando restituisce true; rivalutata su scroll e resize. */
    reopenHidden?: () => boolean;
    /**
     * Aspetto: 'sitoanorma' (predefinito: blu #1a56db, superfici #f2f6fe, IBM Plex Sans se il sito lo carica) oppure
     * 'neutral' (grigi e blu sobrio, font di sistema). Indipendente da theme (chiaro/scuro); il logo resta in entrambi.
     * Le variabili --lc-* e le regole .lc del sito vincono in entrambi i casi.
     */
    look?: 'sitoanorma' | 'neutral';
    /** Chiaro o scuro: 'auto' segue prefers-color-scheme; 'class' segue darkSelector sull'elemento radice. */
    theme?: 'auto' | 'light' | 'dark' | 'class';
    /** Con theme 'class': selettore che indica il tema scuro, provato su <html> e <body> (predefinito 'html.dark'). */
    darkSelector?: string;
    googleConsentMode?: boolean | GoogleConsentModeOptions;
    /** Link «SitoANorma.it» (nofollow) in fondo alle preferenze, mai nel banner di primo livello (predefinito true); false lo toglie. */
    credit?: boolean;
    /** @deprecated Senza effetto dalla 0.21.0: il link del credito è fisso. */
    creditUrl?: string;
    /** @deprecated Senza effetto dalla 0.21.0: il link del credito è fisso. */
    creditUtm?: boolean;
    /**
     * Blocca lo scroll della pagina finché il banner di primo livello (o le preferenze aperte dal banner) attende la scelta,
     * senza spostare il layout; il banner diventa modale (aria-modal, Tab non esce). Predefinito true; false lo disattiva.
     */
    lockScroll?: boolean;
    /** Mesi dopo i quali la scelta viene richiesta (predefinito 6, da 1 a 12; sotto i 6 un avviso in console). */
    maxAgeMonths?: number;
    /** Dominio del cookie legal_consent (es. ".esempio.it" per i sottodomini); predefinito: solo l'host. */
    cookieDomain?: string;
    /** Inserisce il CSS nella pagina (predefinito true); false se carichi dist/cookie-banner.css. */
    injectCss?: boolean;
    /** Nonce CSP per lo <style> inserito; predefinito: quello dello script del banner. */
    nonce?: string;
    /** Ricarica la pagina quando una categoria già concessa viene revocata (predefinito true). */
    reloadOnRevoke?: boolean;
    /** Porta il focus sul banner quando compare (predefinito true). */
    autoFocus?: boolean;
    /** Chiamata a ogni scelta (e al caricamento, con emitOnLoad, se c'è già una scelta valida). */
    onConsent?: (state: ConsentState) => void;
    /** Al caricamento, con una scelta valida già salvata, chiama anche onConsent ed emette legal:consent (predefinito false). */
    emitOnLoad?: boolean;
    /** Messaggi di diagnostica in console anche fuori da localhost (predefinito false). */
    debug?: boolean;
    /**
     * @deprecated Senza effetto dalla 0.23.0: il logo SitoANorma nell'intestazione e sul pulsante flottante è fisso.
     * L'aspetto si cambia con look, theme e le variabili --lc-*. (Solo la build interna dist-platform/ legge ancora questa opzione; lì 'reopen' mette il logo solo sul pulsante flottante.)
     */
    brand?: 'none' | 'sitoanorma' | 'reopen';
    /** false mostra solo il logo, senza la riga «SitoANorma» (predefinito true). */
    brandName?: boolean;
    /**
     * Registro della prova del consenso: 'none' (predefinito), l'URL di un endpoint del proprio server (POST JSON con
     * navigator.sendBeacon, ripiego fetch keepalive, mai bloccante) oppure una funzione che riceve il record.
     */
    record?: 'none' | string | ((record: ConsentRecord) => void);
}
/** Prova del consenso inviata al registro (opzione record). */
export interface ConsentRecord {
    /** Identificativo del consenso (lo stesso di ConsentState.id). */
    id: string;
    /** Data e ora della scelta, ISO 8601 UTC. */
    at: string;
    /** Versione della cookie policy accettata o rifiutata. */
    policy: string;
    /** Versione dello standard data-legal. */
    v: string;
    categories: Categories;
    userAgent: string;
    /** Pagina su cui è stata fatta la scelta (senza query né frammento). */
    url: string;
}
export interface LegalConsentApi {
    /** Stato valido salvato, o null se la scelta non è ancora stata fatta (o va rinnovata). */
    get(): ConsentState | null;
    /** Salva una scelta: le categorie non indicate restano come sono (false se non c'era una scelta). */
    set(categories: Partial<Categories>): ConsentState;
    /** Cancella la scelta e mostra di nuovo il banner. */
    reset(): void;
    /** Apre le preferenze. */
    open(): void;
    /** true se c'è una scelta valida e la categoria è consentita; false prima della scelta. */
    has(category: Category): boolean;
    /** Nasconde (true) o mostra (false) il pulsante di riapertura; null torna al comportamento automatico. */
    setReopenHidden(hidden: boolean | null): void;
    readonly version: string;
}
