// Runs after `astro build`:
// 1. Moves the Content-Security-Policy <meta> to the top of <head>. A CSP <meta> only covers what
//    comes after it, and Astro appends it at the end of <head>.
// 2. Writes dist/csp.txt with the policy, for gateways or web servers that set it as a header.
// 3. Fails the build if a page grows past the size budget: the whole page should fit in the first
//    network round trip (about 14 KB compressed).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_GZIP_BYTES = 14 * 1024;
const dist = new URL('../dist/', import.meta.url).pathname;

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return name.endsWith('.html') ? [p] : [];
  });
}

let failed = false;
const policies = new Set();
for (const file of htmlFiles(dist)) {
  let html = readFileSync(file, 'utf8');
  const meta = html.match(/<meta http-equiv="content-security-policy"[^>]*>/i);
  if (!meta) {
    console.error(`✗ ${file}: no Content-Security-Policy found`);
    failed = true;
    continue;
  }
  html = html.replace(meta[0], '').replace(/<meta charset="utf-8">/i, (m) => `${m}${meta[0]}`);
  writeFileSync(file, html);
  policies.add(
    meta[0]
      .match(/content="([^"]*)"/)[1]
      .replace(/\s+/g, ' ')
      .trim(),
  );

  const gz = gzipSync(html, { level: 9 }).length;
  const rel = file.slice(dist.length);
  const ok = gz <= BUDGET_GZIP_BYTES;
  console.log(`${ok ? '✓' : '✗'} ${rel}: ${html.length} bytes, ${gz} bytes gzip (budget ${BUDGET_GZIP_BYTES})`);
  if (!ok) failed = true;
}
writeFileSync(join(dist, 'csp.txt'), [...policies].join('\n') + '\n');
if (policies.size > 1) console.warn('! Pages have different CSPs; csp.txt lists each one.');
if (failed) process.exit(1);
