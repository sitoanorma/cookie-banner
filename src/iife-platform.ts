/**
 * Build interna: dist-platform/ (non pubblicata su npm), per il plugin WordPress e l'app Shopify. È l'unica che rispetta `brand`:
 * la linea guida 10 di WordPress.org vuole logo e credito spenti finché l'amministratore non li attiva.
 */
import { boot } from './iife.ts';

boot({ look: 'neutral', brand: 'none' });
