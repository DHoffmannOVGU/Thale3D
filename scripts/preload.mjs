// Lists which files each part of the page needs, so that a browser can fetch them at once instead of finding them import by import:
// node scripts/preload.mjs
// It writes the links of the start into ehw/site/index.html and the lists of the subjects into ehw/site/ahead-list.js. Run it after
// adding, removing or renaming a file that others import. An old list does no harm: files that are missing in it only come later.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '../ehw/site'), read = f => readFileSync(join(SITE, f), 'utf8');
const imports = f => [...read(f).matchAll(/^\s*(?:import\b(?!\s*\()|export\b)[^;'"]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)].map(m => relative(SITE, join(SITE, dirname(f), m[1])));
const styles = f => [...read(f).matchAll(/\.href = '([^']+\.css)'/g)].map(m => m[1]);
const graph = (f, seen = new Set()) => { if (!seen.has(f)) { seen.add(f); imports(f).forEach(i => graph(i, seen)); } return seen; };

export function lists() {
  const start = graph('main.js'), links = [...start].map(f => `<link rel="modulepreload" href="${f}">`).join('');
  const entries = [...new Set([...read('focus.js').matchAll(/load: \(\) => import\('\.\/([^']+)'\)/g)].map(m => m[1]))].sort();
  const html = read('index.html').replace(/(<!-- preload[^>]*-->)[^\n]*/, (_, note) => note + links);
  const js = `// Written by scripts/preload.mjs. Do not edit by hand. The files of each subject that the start page has not loaded.\nexport default {\n${entries.map(e => `  '${e}': ${JSON.stringify([...graph(e)].filter(f => !start.has(f)).flatMap(f => [f, ...styles(f)]))}`).join(',\n')}\n};\n`;
  return { 'index.html': html, 'ahead-list.js': js };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [f, s] of Object.entries(lists())) writeFileSync(join(SITE, f), s);
