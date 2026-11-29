/**
 * Build brandizzata: dist/legal-consent.sitoanorma.min.js. Tema, logo e credito SitoANorma attivi di default;
 * `brand: 'none'` o `credit: false` nella configurazione li tolgono.
 */
import { boot } from './iife.ts';

boot({ brand: 'sitoanorma' });
