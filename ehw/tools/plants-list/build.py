"""Turn the totals from fetch.py into ehw/site/plants-list-data.js.

Usage: python3 build.py <folder of fetch.py>
One line per species: scientific name|German|English|group|family|records|last year|mark|GBIF number
Group: f flowering plant, c conifer, e fern or relative, m moss or liverwort, x fossil.
Hybrids and names above the species are left out.
Mark: s only in the national survey on map squares, which gives no year; a only named by a program from photos; u no year for another reason.
"""
import json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
ORDER = {'deu': ['Rote Liste', 'Bavaria', 'EUNIS', 'Catalogue of Life'], 'eng': ['UKSI', 'EUNIS', 'DAISIE', 'TAXREF', 'Catalogue of Life', 'GRIN']}
KEEP = re.compile(r"St|John's|Bethlehem|Solomon's|Bernard's|Winifrid's|Mary|Maria|Michaelmas|Argyll's|London|Virginia|Canary|Parnassus|Venus.*|Alchemilla|Grimmia|Epipactis|Euphrasia|Orlaya")  # English names keep these capitals
GROUP = {'Pinopsida': 'c', 'Ginkgoopsida': 'c', 'Gnetopsida': 'c', 'Polypodiopsida': 'e', 'Lycopodiopsida': 'e'}


def name(sp, lang):
    """The common name from the list we trust most; a preferred name goes first."""
    best = None
    for l, n, src, pref in sp['names']:
        n = re.split(r'[,;(/]', n)[0].strip()
        if l != lang or not n or n.lower() == (sp['canonicalName'] or '').lower():
            continue
        rank = next((i for i, s in enumerate(ORDER[lang]) if s in src), 9)
        if 'Fossil' in src or len(n) > 60:
            continue
        key = (rank, not pref)
        if best is None or key < best[0]:
            best = (key, n)
    if not best:
        return ''
    n = best[1]
    if lang == 'eng':
        n = re.sub(r"[A-Z][a-z']*", lambda m: m[0] if KEEP.fullmatch(m[0]) else m[0].lower(), n)
    return n[0].upper() + n[1:]


def main(folder):
    folder = pathlib.Path(folder)
    d = json.loads((folder / 'counts.json').read_text())
    last = {}
    for span, found in d['years'].items():
        end = int(span.split(',')[1])
        for k in found:
            last[k] = max(last.get(k, 0), end)
    rows, left = [], []
    for k, n in d['all'].items():
        sp = json.loads((folder / 'species' / f'{k}.json').read_text())
        latin = sp['canonicalName'] or ''
        if not re.fullmatch(r'[A-Z][a-z-]+ (×\s?)?[a-z-]{3,}', latin) or latin.endswith(' spec'):
            left.append(latin)
            continue
        if d['fossil'].get(k, 0) >= n:
            g, mark = 'x', ''
        else:
            g = 'm' if sp['phylum'] in ('Bryophyta', 'Marchantiophyta', 'Anthocerotophyta') else GROUP.get(sp['class'], 'f')
            mark = 's' if d['survey'].get(k, 0) == n else 'a' if d['auto'].get(k, 0) == n else '' if k in last else 'u'
        rows.append('|'.join([latin, name(sp, 'deu'), name(sp, 'eng'), g, sp['family'] or '', str(n), str(last.get(k, '')), mark, k]))
    rows.sort()
    out = HERE.parents[1] / 'site' / 'plants-list-data.js'
    out.write_text('// Made by ehw/tools/plants-list/build.py from totals of GBIF.org; do not edit by hand. The columns are explained there.\n'
                   f"export const DAY = '{d['day']}';\nexport const ROWS = `" + '\n'.join(rows).replace('`', '’') + '`;\n')
    print(len(rows), 'species written, left out:', left)


if __name__ == '__main__':
    main(sys.argv[1])
