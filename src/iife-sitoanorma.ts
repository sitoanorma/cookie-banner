/** Build predefinita: dist/cookie-banner.min.js. Aspetto 'sitoanorma' (il sito può cambiarlo), logo SitoANorma fisso. */
import { branded } from './brand.ts';
import { boot } from './iife.ts';

boot({}, branded);
