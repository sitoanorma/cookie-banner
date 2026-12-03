/**
 * Build ESM: `import { init } from '@sitoanorma/cookie-banner'`. Non parte da sola: chiama init(config).
 * Come la build IIFE predefinita, ha `brand: 'sitoanorma'` di default; `brand: 'none'` torna all'aspetto neutro.
 */
import { init as initCore } from './consent.ts';
import type { Config } from './types.ts';

export function init(config: Config = {}, scriptNonce?: string): ReturnType<typeof initCore> {
  return initCore({ ...config, brand: config.brand ?? 'sitoanorma' }, scriptNonce);
}
export { VERSION } from './consent.ts';
export { buildDeclaration, parseDeclaration } from './declaration.ts';
export { DICTIONARIES } from './i18n/index.ts';
export { consentDefaultSnippet } from './gcm.ts';
export type * from './types.ts';
