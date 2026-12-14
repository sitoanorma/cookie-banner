import type { Config } from './types.ts';
/** Avvio comune alle build IIFE: `defaults` sono i valori della build, la configurazione del sito vince; `finalize` fissa ciò che il sito non può cambiare. */
export declare function boot(defaults?: Config, finalize?: (c: Config) => Config): void;
