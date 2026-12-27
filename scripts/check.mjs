// Checks before a merge: node scripts/check.mjs
// Every script parses, every import and file reference exists, and no big file slipped into Git.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const MAX_MB = 5, bad = [];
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
}
for (const f of files.filter(f => f.endsWith('.html')))
  for (const [, p] of readFileSync(f, 'utf8').matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+)"/g))
    if (!existsSync(join(dirname(f), p))) bad.push(`${f}: refers to ${p}, which does not exist`);

if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`${files.length} files are fine`);
