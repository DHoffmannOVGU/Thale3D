"""Splits a CityGML file into gzipped parts of under 5 MB, each a complete file, cut only between buildings.

    python3 split_lod2.py <file.gml> <output folder> [parts]
"""
import gzip, os, re, sys
import xml.etree.ElementTree as ET
from collections import Counter

BLDG = '{http://www.opengis.net/citygml/building/1.0}'
GML_ID = '{http://www.opengis.net/gml}id'
source, out, parts = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 3


def content(data):
    """Ids of buildings and building parts, and the number of XML elements inside the members."""
    root = ET.fromstring(data)
    members = [e for e in root if e.tag.endswith('cityObjectMember')]
    ids = [(e.tag, e.get(GML_ID)) for m in members for e in m.iter() if e.tag in (BLDG + 'Building', BLDG + 'BuildingPart')]
    return len(members), ids, sum(1 for m in members for _ in m.iter())


data = open(source, 'rb').read()
found = list(re.finditer(rb'(?s)<((?:\w+:)?cityObjectMember)\b[^>]*>.*?</\1>', data))
head, tail = data[:found[0].start()], data[found[-1].end():]
gaps = b''.join(data[a.end():b.start()] for a, b in zip(found, found[1:]))
assert not gaps.strip(), 'something stands between the buildings'
whole = content(data)
print('before', whole[0], 'members', Counter(t.split('}')[1] for t, _ in whole[1]), whole[2], 'elements')
assert whole[0] == len(found)

size, groups, group, used = sum(m.end() - m.start() for m in found), [], [], 0
for m in found:
    group.append(m[0])
    used += m.end() - m.start()
    if used >= size * (len(groups) + 1) / parts:
        groups.append(group)
        group = []
if group:
    groups.append(group)
ids, elements = [], 0
for i, group in enumerate(groups, 1):
    text = head + b'\n'.join(group) + tail
    packed = gzip.compress(text, 9, mtime=0)
    path = os.path.join(out, os.path.basename(source).replace('.gml', f'_part{i}of{len(groups)}.gml.gz'))
    assert len(packed) < 5_000_000, f'{path} is {len(packed)} bytes: use more parts'
    with open(path, 'wb') as f:
        f.write(packed)
    n, more, count = content(gzip.open(path).read())   # read back from disk
    links = set(re.findall(rb'xlink:href="#([^"]+)"', text)) - set(re.findall(rb'gml:id="([^"]+)"', text))
    print(os.path.basename(path), len(packed), n, 'members', Counter(t.split('}')[1] for t, _ in more), len(links), 'broken links')
    ids += more
    elements += count
assert ids == whole[1] and len(set(ids)) == len(ids) and elements == whole[2], 'parts differ from the original'
print('after: same buildings in the same order, none doubled,', elements, 'elements')
