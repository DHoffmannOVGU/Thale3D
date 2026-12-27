"""Fetch how often, and in which years, each plant species was recorded around Thale (GBIF.org).

Only totals per species are asked for, never single records or their places, so no exact site of a rare plant ends up in the project.
Usage: python3 fetch.py <folder>      (writes counts.json and one file per species into <folder>/species; can be run again to go on)
"""
import concurrent.futures as cf, json, pathlib, subprocess, sys, time

SURVEY, AUTO = 'e6fab7b3-c733-40b9-8df3-2a03e49532c1', '14d5676a-2c54-4f94-9023-1e8dcd822aa0'  # national survey on map squares, without years; photos named by a program
API = 'https://api.gbif.org/v1/'
AREA = 'taxonKey=6&occurrenceStatus=PRESENT&decimalLatitude=51.70,51.78&decimalLongitude=10.94,11.12'
SPANS = [f'{y},{y}' for y in range(1950, 2027)] + ['1600,1799', '1800,1849', '1850,1899', '1900,1949']


def get(path):
    for i in range(8):
        r = subprocess.run(['curl', '-sSf', '-m', '20', API + path], capture_output=True)
        try:
            return json.loads(r.stdout)
        except ValueError:
            time.sleep(1 + i)
    raise SystemExit('no answer for ' + path + ' ' + r.stderr.decode())


def facet(field, extra=''):
    """All values of a field with the number of records of each. Paging through a long answer loses values, so it is asked family by family."""
    c = get(f'occurrence/search?limit=0&{AREA}{extra}&facet={field}&facetLimit=1000')['facets'][0]['counts']
    out = {x['name']: x['count'] for x in c}
    if len(c) == 1000 or field == 'speciesKey' and len(c) > 300 and 'familyKey' not in extra:
        for f in facet('familyKey', extra):
            out.update(facet(field, f'{extra}&familyKey={f}'))
    return out


def species(key, folder):
    f = folder / f'{key}.json'
    if not f.exists():
        s = get(f'species/{key}')
        names = get(f'species/{key}/vernacularNames?limit=300')['results']
        keep = {k: s.get(k) for k in ('key', 'canonicalName', 'phylum', 'class', 'family', 'rank', 'taxonomicStatus', 'acceptedKey')}
        keep['names'] = [[n['language'], n['vernacularName'], n.get('source', ''), bool(n.get('preferred'))] for n in names if n.get('language') in ('deu', 'eng')]
        f.write_text(json.dumps(keep, ensure_ascii=False))


def main(folder):
    folder = pathlib.Path(folder)
    (folder / 'species').mkdir(parents=True, exist_ok=True)
    with cf.ThreadPoolExecutor(8) as pool:
        if not (folder / 'counts.json').exists():
            years = dict(zip(SPANS, pool.map(lambda y: facet('speciesKey', '&year=' + y), SPANS)))
            data = {'day': time.strftime('%Y-%m-%d'), 'all': facet('speciesKey'), 'years': years, 'datasets': facet('datasetKey'), 'licences': facet('license'), 'basis': facet('basisOfRecord'), 'fossil': {}}
            for part in ('&basisOfRecord=FOSSIL_SPECIMEN', '&basisOfRecord=MATERIAL_CITATION'):  # both are collections of fossil leaves here
                for k, n in facet('speciesKey', part).items():
                    data['fossil'][k] = data['fossil'].get(k, 0) + n
            data['survey'], data['auto'] = facet('speciesKey', '&datasetKey=' + SURVEY), facet('speciesKey', '&datasetKey=' + AUTO)
            (folder / 'counts.json').write_text(json.dumps(data))
        data = json.loads((folder / 'counts.json').read_text())
        list(pool.map(lambda k: species(k, folder / 'species'), data['all']))
    print(len(data['all']), 'species', data['licences'], data['basis'], len(data['fossil']), 'fossil')


if __name__ == '__main__':
    main(sys.argv[1])
