// Build: dist-platform/ (interna, per WordPress e Shopify, fuori da npm e da git), dist/cookie-banner.neutral.min.js (IIFE, parte da solo), dist/cookie-banner.min.js (IIFE brandizzata), dist/cookie-banner.esm.js (ESM), dist/cookie-banner.css, dist/types.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const banner = `/*! @sitoanorma/cookie-banner ${pkg.version} | PolyForm Shield 1.0.0 https://polyformproject.org/licenses/shield/1.0.0 | https://sitoanorma.it | standard data-legal 0.1 */`;
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
rmSync('dist-platform', { recursive: true, force: true });

const common = { bundle: true, target: ['es2020', 'chrome90', 'firefox98', 'safari15.4'], loader: { '.css': 'text' }, legalComments: 'none', banner: { js: banner }, logLevel: 'warning' };

// Il CSS va dentro il JS già minificato.
const css = await build({ entryPoints: ['src/styles.css'], bundle: true, minify: true, write: false, logLevel: 'warning' });
const cssText = css.outputFiles[0].text.trim();
const cssPlugin = { name: 'css-min', setup(b) { b.onLoad({ filter: /styles\.css$/ }, () => ({ contents: cssText, loader: 'text' })); } };

await build({ ...common, entryPoints: ['src/iife-generic.ts'], format: 'iife', minify: true, outfile: 'dist/cookie-banner.neutral.min.js', plugins: [cssPlugin] });
await build({ ...common, entryPoints: ['src/iife-sitoanorma.ts'], format: 'iife', minify: true, outfile: 'dist/cookie-banner.min.js', plugins: [cssPlugin] });
await build({ ...common, entryPoints: ['src/esm.ts'], format: 'esm', minify: false, outfile: 'dist/cookie-banner.esm.js', plugins: [cssPlugin] });
await build({ ...common, entryPoints: ['src/esm.ts'], format: 'esm', minify: true, outfile: 'dist/cookie-banner.esm.min.js', plugins: [cssPlugin] });
// Build interna che rispetta `brand`: minificata e, con lo stesso codice, leggibile (la chiede WordPress.org).
await build({ ...common, entryPoints: ['src/iife-platform.ts'], format: 'iife', minify: true, outfile: 'dist-platform/cookie-banner.min.js', plugins: [cssPlugin] });
await build({ ...common, entryPoints: ['src/iife-platform.ts'], format: 'esm', minify: false, outfile: 'dist-platform/cookie-banner.esm.js', plugins: [cssPlugin] });
await build({ entryPoints: ['src/styles.css'], minify: true, outfile: 'dist/cookie-banner.css', banner: { css: banner }, logLevel: 'warning' });

const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.json', '--noEmit', 'false', '--emitDeclarationOnly', '--declaration', '--rewriteRelativeImportExtensions', '--outDir', 'dist/types', '--rootDir', 'src'], { stdio: 'inherit' });

// Tipi degli export senza codice importabile (CSS e build IIFE): import a solo effetto, senza errore ts2882 con TypeScript 6.
const sideEffect = ['// Import a solo effetto: nessun valore esportato.', 'export {};', ''].join('\n');
writeFileSync('dist/types/css.d.ts', sideEffect);
writeFileSync('dist/types/script.d.ts', sideEffect);
