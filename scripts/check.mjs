// Checks before a merge: node scripts/check.mjs
// Every script parses, every import and file reference exists, no big file slipped into Git, and no two sources share a key.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const MAX_MB = 5, bad = [], sources = new Map();
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter(f => f && existsSync(f));

for (const f of files) {
  const mb = statSync(f).size / 1e6;
  if (mb > MAX_MB) bad.push(`${f}: ${mb.toFixed(1)} MB, the limit is ${MAX_MB} MB (see docs/data.md)`);
  if (!/\.m?js$/.test(f)) continue;
  const src = readFileSync(f, 'utf8');
  const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: src, encoding: 'utf8' });
  if (r.status) bad.push(`${f}: ${r.stderr.trim().split('\n').slice(0, 5).join(' ')}`);
  for (const [, p] of src.matchAll(/^\s*(?:import|export)\b[^;'"]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm))
    if (!existsSync(join(dirname(f), p))) bad.push(`${f}: imports ${p}, which does not exist`);
  if (!f.startsWith('ehw/site/') || f.includes('/vendor/') || src.length > 4e5) continue;
  // names that are imported but never used: only a note
  for (const [, all, one, some = ''] of src.matchAll(/^import\s*(?:\*\s*as\s+(\w+)|(\w+)?\s*,?\s*(?:\{([^}]*)\})?)\s*from/gm))
    for (const n of [all, one, ...some.split(',').map(x => x.trim().split(/\s+as\s+/).pop())])
      if (n && [...src.matchAll(new RegExp(`(?<!\\w|(?<!\\.\\.)\\.)${n.replace('$', '\\$')}(?!\\w)`, 'g'))].length < 2) console.log(`Note: ${f} imports ${n} and does not use it`);
  // all subjects fill the same list of sources, so a key must mean the same everywhere
  for (const [, o] of src.matchAll(/(?:Object\.assign\(SRC, |export const SRC\s*=\s*)(\{[\s\S]*?\s*\})(?:\)|;)/g))
    for (const [k, [name, url]] of Object.entries(Function(`return ${o}`)())) {
      const was = sources.get(k); if (was && (was.url !== url || was.name !== name)) bad.push(`${f}: the source "${k}" is another one in ${was.f}, use a new key`);
      sources.set(k, { name, url, f });
    }
}
for (const f of files.filter(f => f.endsWith('.html')))
  for (const [, p] of readFileSync(f, 'utf8').matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+)"/g))
    if (!existsSync(join(dirname(f), p))) bad.push(`${f}: refers to ${p}, which does not exist`);

if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`${files.length} files are fine`);
