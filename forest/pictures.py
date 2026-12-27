"""Pictures of a good, a typical and a bad place, and an overview map.

    python3 pictures.py <work folder> <results folder>

White circle: crown marked by eye. Dots: tree list.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from common import load, view

F, Z, M = ImageFont.load_default(17), 6, 6
COLOUR = {2014: (255, 210, 0), 2016: (255, 120, 0), 2018: (255, 40, 60)}


def panel(work, p, name, text, dots=(), marks=(), colour=(255, 40, 200)):
    w = 125 + 2 * M; im = view(work, name, p['row'] - M, p['col'] - M, w, w, Z); d = ImageDraw.Draw(im)
    d.rectangle([M * Z, M * Z, (M + 125) * Z, (M + 125) * Z], outline='yellow')
    for x, y, r in marks:
        x, y, r = (x * 5 + M) * Z, (y * 5 + M) * Z, r * 5 * Z; d.ellipse([x - r, y - r, x + r, y + r], outline='white', width=2)
    for r, c in dots:
        x, y = (c - p['col'] + M) * Z, (r - p['row'] + M) * Z; d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=colour, outline='black')
    d.rectangle([0, 0, w * Z, 24], fill='black'); d.text((6, 3), text, fill='white', font=F); return im


def row(ims, path):
    o = Image.new('RGB', (sum(i.width + 6 for i in ims) - 6, ims[0].height), 'white'); x = 0
    for i in ims:
        o.paste(i, (x, 0)); x += i.width + 6
    o.save(path, quality=85); print(path, o.size)


def main(work, out):
    P = {p['id']: p for p in json.load(open(f'{out}/plots.json'))}; S = json.load(open(f'{out}/marks.json')); k = np.load(f'{work}/tracks.npz'); T = k['T']
    new = np.load(f'{work}/trees2024.npy')[:, :2]; t18 = T[k['last'] == 2018]; gone = T[k['status'] == 'gone']
    for n, i in (('good_1', 'L6'), ('good_2', 'L5')):
        row([panel(work, P[i], 'img2018', f'{i}  April 2018: conifers found', t18[:, 1:3], S['conifers_2018_as_seen'][i]),
             panel(work, P[i], 'img2024', 'August 2024: gone, true position', gone[:, 3:5], colour=(255, 40, 60)), panel(work, P[i], 'img2026', 'May 2026')], f'{out}/{n}_lost_conifers.jpg')
    for n, i in (('typical_broadleaf', 'B7'), ('bad_gorge', 'S4')):
        row([panel(work, P[i], 'img2026', f'{i}  May 2026: marked by eye', (), S['standing_2026'][i]), panel(work, P[i], 'img2024', 'August 2024: trees found', new, S['standing_2026'][i])], f'{out}/{n}.jpg')
    i = 'C4'; p = P[i]; moved = dict(p); dr = np.median(t18[np.hypot(t18[:, 3] - p['row'] - 62, t18[:, 4] - p['col'] - 62) < 60][:, 1:5], 0)
    moved['row'] = int(p['row'] + dr[0] - dr[2]); moved['col'] = int(p['col'] + dr[1] - dr[3])
    row([panel(work, moved, 'img2018', f'{i}  April 2018: crowns are clear', (), S['conifers_2018_lean_corrected'][i]), panel(work, p, 'img2024', 'August 2024: found, far too few', new, S['conifers_2018_lean_corrected'][i]),
         panel(work, p, 'shade', 'height model 2024: crowns run together')], f'{out}/bad_dense_conifers.jpg')
    a = np.asarray(load(work, 'img2024')[::5, ::5, :3]).astype('f4'); g = (np.clip(a.mean(2) / 160, 0, 1) * 150).astype(np.uint8); im = Image.fromarray(np.repeat(g[..., None], 3, 2)); d = ImageDraw.Draw(im)
    for y in (2018, 2016, 2014):
        for r, c in T[(k['last'] == y) & (k['status'] == 'gone')][:, 3:5] / 5:
            q = 1 if y == 2018 else 3; d.ellipse([c - q, r - q, c + q, r + q], fill=COLOUR[y])
    d.rectangle([0, 0, 760, 34], fill='black')
    for x, y, s in ((8, 2014, 'needles gone 2014-2016'), (258, 2016, '2016-2018'), (400, 2018, 'height gone 2018-2024')):
        d.ellipse([x, 11, x + 12, 23], fill=COLOUR[y]); d.text((x + 18, 7), s, fill='white', font=F)
    im.save(f'{out}/map_lost_conifers.jpg', quality=85); print(im.size)


if __name__ == '__main__':
    main(*sys.argv[1:3])
