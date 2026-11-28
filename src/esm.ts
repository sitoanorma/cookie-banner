/** Build ESM: `import { init } from '@sitoanorma/legal-consent'`. Non parte da sola: chiama init(config). */
export { init, VERSION } from './consent.ts';
export { buildDeclaration, parseDeclaration } from './declaration.ts';
export { DICTIONARIES } from './i18n/index.ts';
export type * from './types.ts';
