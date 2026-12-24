/**
 * Uno script bloccato parte a pagina pronta: DOMContentLoaded e load sono già passati e chi li aspetta non girerebbe mai.
 * Finché ci sono script riattivati da eseguire, le registrazioni fatte da loro (e solo da loro) per un evento già passato
 * vengono raccolte e chiamate una volta, quando tutti gli script in coda sono pronti.
 *
 * Non si rilancia nessun evento: i gestori della pagina già scattati non girano di nuovo. Chi ha registrato si riconosce da
 * document.currentScript, quindi restano fuori i moduli ES e il codice che si registra da un timer o da una promessa.
 */
export declare class LateEvents {
    private scripts;
    /** Script ancora attesi prima di chiamare i gestori; `live` conta anche quelli che hanno superato il tempo massimo. */
    private waiting;
    private live;
    private list;
    private undo;
    private jq;
    private onload;
    private running;
    private seen;
    private doc;
    private win;
    constructor(doc: Document);
    /** Prima di inserire uno script riattivato. */
    begin(script: HTMLScriptElement): void;
    /** Lo script è stato eseguito, o si è smesso di aspettarlo. */
    ready(): void;
    /** Lo script non eseguirà più niente di sincrono. */
    end(): void;
    private passed;
    private ours;
    /** true se il gestore va chiamato da qui perché il suo evento è già passato. */
    private late;
    private push;
    private event;
    private schedule;
    private flush;
    private install;
    private uninstall;
    /** Sostituisce una proprietà e prepara il ripristino, che non tocca un valore messo nel frattempo da altri. */
    private swap;
    private listen;
    /**
     * `window.onload = f` a pagina caricata. A questi script la proprietà risulta vuota: con il classico
     * `var prima = window.onload; window.onload = function () { prima(); mia(); }` il gestore già scattato girerebbe due volte.
     */
    private onloadProperty;
    /** jQuery registra sull'elemento un solo gestore per evento: il secondo `$(window).on('load')` non passa da addEventListener. */
    private jquery;
}
