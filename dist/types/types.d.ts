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
export interface CookieInfo {
    name: string;
    duration: string;
    purpose?: string;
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
    providerPolicy: string;
    credit: string;
    /** Credito della build brandizzata. */
    creditBrand: string;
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
    texts?: Partial<Omit<Texts, 'categories' | 'purposes'>> & {
        categories?: Partial<Record<Category, Partial<CategoryText>>>;
        purposes?: Partial<Record<Category, string>>;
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
    /** Pulsante flottante «Preferenze cookie»; false se il sito ha già un suo comando reopen. */
    reopenButton?: 'bottom-left' | 'bottom-right' | false;
    theme?: 'auto' | 'light' | 'dark';
    googleConsentMode?: boolean | GoogleConsentModeOptions;
    /** Credito «Banner gratuito di SitoANorma» nelle preferenze (predefinito true). */
    credit?: boolean;
    /** Mesi dopo i quali la scelta viene richiesta (predefinito 6). */
    maxAgeMonths?: number;
    /** Dominio del cookie legal_consent (es. ".esempio.it" per i sottodomini); predefinito: solo l'host. */
    cookieDomain?: string;
    /** Inserisce il CSS nella pagina (predefinito true); false se carichi dist/sitoanorma-cookie.css. */
    injectCss?: boolean;
    /** Nonce CSP per lo <style> inserito; predefinito: quello dello script del banner. */
    nonce?: string;
    /** Ricarica la pagina quando una categoria già concessa viene revocata (predefinito true). */
    reloadOnRevoke?: boolean;
    /** Porta il focus sul banner quando compare (predefinito true). */
    autoFocus?: boolean;
    onConsent?: (state: ConsentState) => void;
    /** 'sitoanorma': tema, logo e credito SitoANorma (predefinito in sitoanorma-cookie.min.js e nella build ESM; non nella build neutral); 'none': aspetto neutro. */
    brand?: 'none' | 'sitoanorma';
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
    /** true se la categoria è consentita. */
    has(category: Category): boolean;
    readonly version: string;
}
