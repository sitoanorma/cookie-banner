import { init as initCore } from './consent.ts';
import type { Config } from './types.ts';
export declare function init(config?: Config, scriptNonce?: string): ReturnType<typeof initCore>;
export { VERSION } from './consent.ts';
export { buildDeclaration, parseDeclaration } from './declaration.ts';
export { DICTIONARIES } from './i18n/index.ts';
export { consentDefaultSnippet } from './gcm.ts';
export type * from './types.ts';
