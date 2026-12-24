/** Dichiarazione dei servizi: <script type="application/json" data-legal="cookie-declaration">. */
import type { Category, Declaration, Service, StorageType } from './types.ts';
export declare const STORAGE_TYPES: readonly StorageType[];
export declare const isStorageType: (t: unknown) => t is StorageType;
export declare const DECLARATION_SELECTOR = "script[type=\"application/json\"][data-legal=\"cookie-declaration\"]";
/** Tiene solo i campi dello standard e scarta le voci senza id, nome o categoria valida. */
export declare function cleanServices(input: unknown): Service[];
/** true per una data vera nel formato AAAA-MM-GG. */
export declare function isDate(v: string): boolean;
/** `updated` resta solo se è una data: una versione come "v3" non deve stare lì (SPEC, sezione 12). */
export declare function buildDeclaration(services: Service[], updated?: string): Declaration;
export declare function parseDeclaration(json: string | null | undefined): Declaration | null;
export declare function byCategory(services: Service[]): Record<Category, Service[]>;
/** Il JSON da mettere nello <script> (con "<" protetto, così non chiude lo script). */
export declare function declarationJson(d: Declaration): string;
