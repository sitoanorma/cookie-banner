/**
 * Build brandizzata: dist/cookie-banner.min.js. Logo e nome SitoANorma attivi di default (i colori dipendono da theme e dalle variabili --lc-*);
 * `brand: 'none'` nella configurazione li toglie.
 */
import { boot } from './iife.ts';

boot({ brand: 'sitoanorma' });
