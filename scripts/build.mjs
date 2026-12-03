// Build: dist/sitoanorma-cookie.neutral.min.js (IIFE, parte da solo), dist/sitoanorma-cookie.min.js (IIFE brandizzata), dist/sitoanorma-cookie.esm.js (ESM), dist/sitoanorma-cookie.css, dist/types.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const banner = `/*! sitoanorma-cookie ${pkg.version} | MIT | https://sitoanorma.it | standard data-legal 0.1 */`;
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

const common = { bundle: true, target: ['es2020', 'chrome90', 'firefox98', 'safari15.4'], loader: { '.css': 'text' }, legalComments: 'none', banner: { js: banner }, logLevel: 'warning' };

// Il CSS va dentro il JS già minificato.
const css = await build({ entryPoints: ['src/styles.css'], bundle: true, minify: true, write: false, logLevel: 'warning' });
const cssText = css.outputFiles[0].text.trim();
const cssPlugin = { name: 'css-min', setup(b) { b.onLoad({ filter: /styles\.css$/ }, () => ({ contents: cssText, loader: 'text' })); } };

await build({ ...common, entryPoints: ['src/iife-generic.ts'], format: 'iife', minify: true, outfile: 'dist/sitoanorma-cookie.neutral.min.js', plugins: [cssPlugin] });
await build({ ...common, entryPoints: ['src/iife-sitoanorma.ts'], format: 'iife', minify: true, outfile: 'dist/sitoanorma-cookie.min.js', plugins: [cssPlugin] });
await build({ ...common, entryPoints: ['src/esm.ts'], format: 'esm', minify: false, outfile: 'dist/sitoanorma-cookie.esm.js', plugins: [cssPlugin] });
await build({ ...common, entryPoints: ['src/esm.ts'], format: 'esm', minify: true, outfile: 'dist/sitoanorma-cookie.esm.min.js', plugins: [cssPlugin] });
await build({ entryPoints: ['src/styles.css'], minify: true, outfile: 'dist/sitoanorma-cookie.css', banner: { css: banner }, logLevel: 'warning' });

const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.json', '--noEmit', 'false', '--emitDeclarationOnly', '--declaration', '--rewriteRelativeImportExtensions', '--outDir', 'dist/types', '--rootDir', 'src'], { stdio: 'inherit' });
