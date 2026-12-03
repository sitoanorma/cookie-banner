/** Build neutra: dist/cookie-banner.neutral.min.js. Aspetto 'neutral' e nessun brand; la configurazione del sito può cambiarli. */
import { boot } from './iife.ts';

boot({ look: 'neutral', brand: 'none' });
