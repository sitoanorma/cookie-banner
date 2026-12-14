/**
 * Build ESM: `import { init } from '@sitoanorma/cookie-banner'`. Non parte da sola: chiama init(config).
 * Come nelle build IIFE pubbliche il logo SitoANorma è fisso; l'aspetto si cambia con `look` e le variabili --lc-*.
 */
import { branded } from './brand.ts';
import { init as initCore } from './consent.ts';
import type { Config } from './types.ts';

export function init(config: Config = {}, scriptNonce?: string): ReturnType<typeof initCore> {
  return initCore(branded(config), scriptNonce);
}
export { VERSION } from './consent.ts';
export { buildDeclaration, parseDeclaration } from './declaration.ts';
export { DICTIONARIES } from './i18n/index.ts';
export { consentDefaultSnippet } from './gcm.ts';
export type * from './types.ts';
