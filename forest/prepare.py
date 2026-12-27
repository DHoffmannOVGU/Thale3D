"""Step 1: turns the raw files into plain arrays on one 0.2 m grid.

    python3 prepare.py <folder with the unpacked raw files> <newest .tif> <work folder>

Row 0 is the northern edge (N 5734000), column 0 the western edge (E 638000).
"""
import sys, laspy, numpy as np, tifffile
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import map_coordinates

E0, N1, PX, SIZE = 638000, 5734000, 0.2, 10000


def image(job):
    path, out = job
    np.save(out, tifffile.imread(path))


def surface(raw, out):
    las = laspy.read(f'{raw}/bdom20rgbi_32_638_5732_2_st_2024.laz')
    col = np.round((np.asarray(las.x) - E0) / PX - 0.5).astype(np.int32)
    row = np.round((N1 - np.asarray(las.y)) / PX - 0.5).astype(np.int32)
    print('points', len(col), 'columns', col.min(), col.max(), 'rows', row.min(), row.max())
    z = np.full((SIZE, SIZE), np.nan, np.float32)
    z[row, col] = las.z
    print('cells without a point', int(np.isnan(z).sum()))
    np.save(f'{out}/dsm.npy', z)
    print('classes', dict(zip(*[a.tolist() for a in np.unique(las.classification, return_counts=True)])))
    for name in ('synthetic', 'key_point', 'withheld', 'overlap', 'return_number', 'user_data', 'point_source_id', 'intensity'):
        v = np.asarray(las[name]); u = np.unique(v)
        print(name, len(u), u[:8].tolist())
        if name == 'synthetic':
            s = np.zeros((SIZE, SIZE), bool); s[row, col] = v == 1; np.save(f'{out}/synthetic.npy', s)
            print('  interpolated share', float(s.mean()))


def ground(raw, out):
    dgm = tifffile.imread(f'{raw}/dgm1_32_638_5732_2_st_2024.tif').astype(np.float32)
    tags = {t.name: t.value for t in tifffile.TiffFile(f'{raw}/dgm1_32_638_5732_2_st_2024.tif').pages[0].tags if 'Model' in t.name}
    print('ground', dgm.shape, dgm.min(), dgm.max(), tags)
    c = ((np.arange(SIZE) + 0.5) * PX) - 0.5
    z = np.empty((SIZE, SIZE), np.float32)
    for i in range(0, SIZE, 1000):
        rr, cc = np.meshgrid(c[i:i + 1000], c, indexing='ij')
        z[i:i + 1000] = map_coordinates(dgm, [rr, cc], order=1, mode='nearest')
    np.save(f'{out}/dtm.npy', z)


if __name__ == '__main__':
    raw, newest, out = sys.argv[1:]
    jobs = [(f'{raw}/dop20rgbi_32_638_5732_2_st_{y}.tif', f'{out}/img{y}.npy') for y in (2014, 2016, 2018, 2024)]
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(image, jobs + [(newest, f'{out}/img2026.npy')]))
    ground(raw, out)
    surface(raw, out)
    np.save(f'{out}/chm.npy', np.load(f'{out}/dsm.npy') - np.load(f'{out}/dtm.npy'))        # height above ground, August 2024
