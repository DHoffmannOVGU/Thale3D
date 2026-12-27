"""Shared by the bakes of the granite cliffs (rosstrappe/bake.py, hexentanzplatz/cliffs.py): joints in the rock, thinning and packing of meshes"""
import base64, zlib
import numpy as np, pyfqmr


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rnd(i, j, k, s):
    h = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + k.astype(np.int64) * 2147483647 + s * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffffff).astype(np.float32) / 0xffffff


def blocks(u, v, w, s):
    """Uneven blocks: a random number for the block at each point, and the distance to the nearest joint (0 at the joint)"""
    i, j, k = (np.floor(q).astype(np.int32) for q in (u, v, w))
    a = np.full(np.shape(u), 9., np.float32); b, n = a.copy(), np.zeros(np.shape(u), np.float32)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            for dk in (-1, 0, 1):
                I, J, K = i + di, j + dj, k + dk
                d = np.maximum(np.maximum(np.abs(I + .15 + .7 * rnd(I, J, K, s) - u), np.abs(J + .2 + .6 * rnd(I, J, K, s + 1) - v)), np.abs(K + .15 + .7 * rnd(I, J, K, s + 2) - w))
                new = d < a
                b = np.where(new, a, np.minimum(b, d)); n = np.where(new, rnd(I, J, K, s + 3), n); a = np.where(new, d, a)
    return n, b - a


def thin(v, f, count, border=False):
    used = np.unique(f); new = np.zeros(len(v), np.int64); new[used] = np.arange(len(used)); q = pyfqmr.Simplify()
    q.setMesh(v[used].astype(np.float64), new[f].astype(np.int32)); q.simplify_mesh(target_count=count, aggressiveness=7, preserve_border=border, verbose=False)
    p, g, _ = q.getMesh(); return p, g


def normals(p, g):
    n = np.zeros_like(p); c = np.cross(p[g[:, 1]] - p[g[:, 0]], p[g[:, 2]] - p[g[:, 0]])
    for k in range(3): np.add.at(n, g[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


z64 = lambda a: base64.b64encode(zlib.compress(a.tobytes(), 9)).decode()


def pack(P, f, extra, unit):
    """Orders a mesh so that neighbours lie together, and stores it as differences"""
    f = f[np.lexsort((np.floor(P[f[:, 0], 0] / 4), np.floor(P[f[:, 0], 2] / 4)))]
    _, first = np.unique(f.ravel(), return_index=True); seq = f.ravel()[np.sort(first)]; back = np.zeros(len(P), np.int64); back[seq] = np.arange(len(seq))
    o = np.round(P[seq[0]], 1); Q = np.diff(np.round((P[seq] - o) / unit).astype(np.int64), axis=0, prepend=0).T.ravel(); assert abs(Q).max() < 32768
    B = np.stack([np.clip(np.round(b[seq] * 255), 0, 255) for b in extra], 1).astype(np.uint8)
    return "{n:%d,o:%s,u:%g,p:'%s',i:'%s',b:'%s'}" % (len(seq), [float(t) for t in o], unit, z64(Q.astype('<i2')), z64(np.diff(back[f].ravel(), prepend=0).astype('<i4')), z64(B.T))
