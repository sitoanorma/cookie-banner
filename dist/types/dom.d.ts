/** Piccoli aiuti DOM: niente innerHTML, i testi di configurazione diventano sempre nodi di testo. */
type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | number | boolean | null | undefined>;
export declare function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs, children?: Child[]): HTMLElementTagNameMap[K];
/** Icona decorativa (aria-hidden) da un path 24×24. */
export declare function icon(d: string): SVGSVGElement;
export declare const ICON_CLOSE = "M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 0 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4z";
export declare const ICON_COOKIE = "M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5zm-3.5 7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-7 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2z";
/** Logo SitoANorma: quadrato blu (rx 10) con scudo bianco, decorativo. */
export declare function logo(size?: number): SVGSVGElement;
export declare const uid: (p: string) => string;
export declare function focusables(root: Element): HTMLElement[];
/** Indirizzo usabile in un link: percorsi del sito, http(s) e mailto. Un "javascript:" arrivato dalla configurazione si scarta. */
export declare function safeHref(url: unknown): string | undefined;
export declare function isShown(el: Element | null | undefined): el is HTMLElement;
export {};
