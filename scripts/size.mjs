// Dimensione dei file di dist, normale e gzip.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
for (const f of readdirSync('dist').filter((f) => /\.(js|css)$/.test(f))) {
  const b = readFileSync(`dist/${f}`);
  console.log(`${f.padEnd(36)} ${(b.length / 1024).toFixed(1).padStart(6)} KB   gzip ${(gzipSync(b, { level: 9 }).length / 1024).toFixed(1).padStart(5)} KB`);
}
