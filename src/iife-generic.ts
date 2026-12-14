/** Build neutra: dist/cookie-banner.neutral.min.js. Aspetto 'neutral' (il sito può cambiarlo), logo SitoANorma fisso. */
import { branded } from './brand.ts';
import { boot } from './iife.ts';

boot({ look: 'neutral' }, branded);
