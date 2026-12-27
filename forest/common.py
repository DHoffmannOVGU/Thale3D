"""Shared helpers: grid <-> coordinates, loading, and picture crops."""
import numpy as np
from PIL import Image, ImageDraw

E0, N1, PX, SIZE = 638000, 5734000, 0.2, 10000
YEARS = (2014, 2016, 2018, 2024, 2026)
GREEN = {2014: 0.28, 2016: 0.36, 2018: 0.27}    # NDVI above this = evergreen in the leafless images (dip between the two humps)


def load(work, name):
    return np.load(f'{work}/{name}.npy', mmap_mode='r')


def to_en(row, col):
    return E0 + (np.asarray(col) + 0.5) * PX, N1 - (np.asarray(row) + 0.5) * PX


def to_rc(e, n):
    return (N1 - np.asarray(n)) / PX - 0.5, (np.asarray(e) - E0) / PX - 0.5


def ndvi(rgbi):
    r, i = rgbi[..., 0].astype(np.float32), rgbi[..., 3].astype(np.float32)
    return (i - r) / (i + r + 1)


def stretch(a, lo=1, hi=99, gamma=0.8):
    a = a.astype(np.float32)
    l, h = np.percentile(a, lo, axis=(0, 1)), np.percentile(a, hi, axis=(0, 1))
    return (np.clip((a - l) / np.maximum(h - l, 1), 0, 1) ** gamma * 255).astype(np.uint8)


def view(work, name, r, c, h, w, zoom=4):
    """One crop as a picture. name: img2018, cir2018 (infrared), chm, or shade."""
    if name[:3] == 'cir':
        a = stretch(load(work, 'img' + name[3:])[r:r + h, c:c + w][..., [3, 0, 1]])
    elif name[:3] == 'img':
        a = stretch(load(work, name)[r:r + h, c:c + w, :3])
    else:
        z = np.array(load(work, 'chm')[r:r + h, c:c + w])
        if name == 'chm':
            a = np.repeat((np.clip(z / 30, 0, 1) * 255).astype(np.uint8)[..., None], 3, 2)
        else:
            gy, gx = np.gradient(z, PX)
            s = (gx - gy) / np.sqrt(2) / np.sqrt(1 + gx ** 2 + gy ** 2)
            a = np.repeat(np.clip(140 - 110 * s, 0, 255).astype(np.uint8)[..., None], 3, 2)
    return Image.fromarray(a).resize((w * zoom, h * zoom), Image.BICUBIC)


def panels(work, names, r, c, h, w, zoom=4, cols=3, grid=0, draw=None):
    rows = -(-len(names) // cols)
    out = Image.new('RGB', (cols * (w * zoom + 6), rows * (h * zoom + 6)), 'white')
    for k, name in enumerate(names):
        im = view(work, name, r, c, h, w, zoom)
        d = ImageDraw.Draw(im)
        if grid:
            for g in range(0, max(h, w), grid):
                d.line([(g * zoom, 0), (g * zoom, h * zoom)], fill=(255, 255, 0), width=1)
                d.line([(0, g * zoom), (w * zoom, g * zoom)], fill=(255, 255, 0), width=1)
        if draw:
            draw(d, name, zoom)
        d.rectangle([0, 0, 58, 13], fill='black'); d.text((3, 1), name, fill='white')
        out.paste(im, ((k % cols) * (w * zoom + 6), (k // cols) * (h * zoom + 6)))
    return out
