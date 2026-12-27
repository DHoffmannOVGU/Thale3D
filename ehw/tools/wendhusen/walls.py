"""Walls around Kloster Wendhusen and the outline of the lost church, for ehw/site/wendhusen-walls.js and wendhusen-past.js.

    python3 walls.py            needs: pip install pyproj

Prints the courses below in the frame of the yard (wendhusen.js: origin in the middle of the tower, x = east along the church, z = south).

Where they come from
  course   OpenStreetMap (barrier=wall), read from Overture Maps 2026-12-16, theme base, type infrastructure, with ../terrain-bake/ov.py.
           Checked on the state survey's aerial images (20 cm) of 2014, 2016, 2018, 2024 and 2026: every wall lies within 0.8 m of its line;
           the two that were off by more than 0.4 m are moved (off).
  height   Length of the shadows on the images of 29 March 2014 and 21 April 2016. The sun's height (38.9 and 38.7 degrees) follows from the
           day and from the direction of the shadows. The two flights differ by up to 0.7 m, the mean is used, so take it as +-0.4 m.
           The surface model of 2024 (20 cm, from images) agrees roughly (1.5 to 2.6 m) but rounds such thin things off.
  church   The society that runs the museum laid out the dug foundations in the lawn. They are traced from the same images: outer edges
           within about 0.3 m. The south side lies under the brick house and is mirrored; the dig plan on display shows it the same way.

Why the first model had no walls: the survey's 3D buildings hold buildings only, its ground model leaves walls out, and the map was only asked
for buildings, roads and water.
Sources: (c) OpenStreetMap contributors (ODbL); (c) GeoBasis-DE / LVermGeo ST, dl-de/by-2-0.
"""
import math
from pyproj import Transformer

LON, LAT = 11.028333, 51.745556
KX, KY = 111320 * math.cos(math.radians(LAT)), 111240
C, S = math.cos(math.pi / 6), .5
AT, TURN = (1833.8, -301.6), math.radians(-35.5)
back = Transformer.from_crs(25832, 4326, always_xy=True)

# metres east of 641000 and north of 5735000; off = moved to the right of the course
WALLS = {
    'yard': (2.6, 0, [(401.9, 877.8), (421.4, 869.4), (440, 870.9), (458.0, 878.3)]),
    'garden south': (2.6, 0, [(464.7, 881.1), (468.4, 882.8), (478.9, 887.6), (485.2, 893.1)]),
    'cross': (2.0, 0, [(468.4, 882.8), (463.7, 894), (462.3, 894.1)]),
    'garden east': (2.0, 0, [(499.7, 913.2), (506.1, 921.9), (510.8, 928.5), (512.7, 934.4), (512, 939.2)]),
    'garden north-east': (2.6, 0, [(512, 939.2), (503.7, 950.3), (495.5, 960.2)]),
    'garden north': (2, 0, [(495.5, 960.2), (474.9, 959.8), (465.4, 960), (441.2, 963.1), (429.1, 964.6)]),
    'church lane': (2.5, 0, [(429.1, 964.6), (417.9, 982.8)]),
    'churchyard': (1.1, 0, [(417.9, 982.8), (392.2, 976), (377.7, 976.1)]),
    'west': (1.8, -.6, [(377.7, 976.1), (377.8, 949), (377.9, 940.5), (382, 940.8), (382, 936.6)]),
    'middle': (2.1, 0, [(439, 935.8), (441.2, 963.1)]),
    'across the road': (2.7, .8, [(350.3, 899.2), (354.5, 898), (353.3, 893.3), (360.8, 890.8), (366.5, 888.3), (372.1, 885.2), (380.3, 879.9), (407.3, 865.6), (411.2, 864.9)]),
}


def yard(e, n):
    lo, la = back.transform(641000 + e, 5735000 + n)
    a, b = (lo - LON) * KX, (la - LAT) * KY
    x, z = a * C + b * S - AT[0], a * S - b * C - AT[1]
    return round(x * math.cos(TURN) - z * math.sin(TURN), 1), round(x * math.sin(TURN) + z * math.cos(TURN), 1)


for name, (h, off, line) in WALLS.items():
    moved = []
    for i, (e, n) in enumerate(line):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        l = math.dist(a, b)
        moved.append((e + (b[1] - a[1]) / l * off, n - (b[0] - a[0]) / l * off))
    print(f'{name}: h {h}, {round(sum(math.dist(a, b) for a, b in zip(line, line[1:])))} m,', [list(yard(*p)) for p in moved])
