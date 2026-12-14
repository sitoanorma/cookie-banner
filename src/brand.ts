/** Build pubbliche: il marchio SitoANorma (logo nell'intestazione e sul pulsante flottante) è fisso; `brand` del sito è ignorato. */
import type { Config } from './types.ts';

export function branded(config: Config = {}): Config {
  if (config.brand === 'none') {
    console.warn("[sitoanorma] brand: 'none' non ha più effetto dalla 0.23.0: il logo resta. Per l'aspetto usa look: 'neutral' e le variabili --lc-*.");
  }
  return { ...config, brand: 'sitoanorma' };
}
