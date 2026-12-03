/**
 * Build brandizzata: dist/cookie-banner.min.js. Logo, nome e credito SitoANorma attivi di default (i colori dipendono da theme e dalle variabili --lc-*);
 * `brand: 'none'` o `credit: false` nella configurazione li tolgono.
 */
import { boot } from './iife.ts';

boot({ brand: 'sitoanorma' });
