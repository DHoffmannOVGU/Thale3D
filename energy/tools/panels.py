"""Finds solar panels on roofs in the state survey's aerial images (20 cm a pixel), year by year.

python panels.py align          shift of every building in every year against 2024 (tall roofs lean in aerial images)
python panels.py train          learn panels from labelled French roofs (BDAPPV)
python panels.py adapt          go on learning with checked spots from Thale
python panels.py find           probability map for every year
python panels.py areas          marked area on every building in every year, to be checked by eye
python panels.py sums           write energy/data/panels.json from the finds checked by eye

align, find and areas work on all map squares in dop/, or on those named after the step.

Files in ENERGY_DATA:
  roofs.pkl                     from lod2.py
  dop/TILE_YEAR-MM-DD_rgb.jpg   aerial images, 10,000 x 10,000 pixels; TILE as in 326405734 (zone 32, 640 km east, 5734 km north)
  bdappv/*.npz                  i: 200 x 200 image, m: panel mask, from https://zenodo.org/records/7358126
  panels/spots.npz              checked spots in Thale: i image, m panel mask, v pixels that count
  panels/checked.json           centre square: finds checked by eye, area in m2 for each year, group "found" or "sample"
  panels/labels.json            centre square: random sample of buildings, panels yes, no or unclear for each year
  panels/checked_rest.json      the same for the other squares
  panels/labels_rest.json       the same for the other squares
All five files of finds, labels and spots describe single private buildings, so they stay out of the repository.
Solar heating collectors look the same from above and are counted as panels.
"""
import glob
import json
import os
import pickle
import sys

import numpy as np
from PIL import Image, ImageDraw

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
Image.MAX_IMAGE_PIXELS = None
DATA = os.path.expanduser(os.environ.get("ENERGY_DATA", "~/energy-data")) + "/"
RESULT = os.path.join(os.path.dirname(__file__), "..", "data", "panels.json")
YEARS = ("2014", "2016", "2018", "2024", "2026")
REFERENCE = "2024"
SCALE, SIDE = 5, 10000  # pixels a metre, size of a tile
CROP = 192


def tiles():
    return sys.argv[2:] or sorted({os.path.basename(p)[:9] for p in glob.glob(DATA + "dop/*_rgb.jpg")})


def image(tile, year):
    return np.asarray(Image.open(glob.glob(f"{DATA}dop/{tile}_{year}-*_rgb.jpg")[0]).convert("RGB"))


def pixels(face, tile):
    """Outline of a roof face in image pixels."""
    west, north = int(tile[2:5]) * 1000, int(tile[5:]) * 1000 + 2000
    return [((x - west) * SCALE, (north - y) * SCALE) for x, y in face[3][0][:, :2]]


def align(tile):
    from scipy.ndimage import sobel

    def edges(a):
        a = a.astype(np.float32).mean(2)
        g = np.hypot(sobel(a, 0), sobel(a, 1))
        return (g - g.mean()) / (g.std() + 1)

    reach = 16  # largest shift that is tried, in pixels
    far = np.hypot(*np.mgrid[-reach:reach + 1, -reach:reach + 1])
    images = {y: image(tile, y) for y in YEARS}
    result = []
    for number, roof in enumerate(pickle.load(open(DATA + "roofs.pkl", "rb"))):
        points = np.array([p for f in roof["faces"] for p in pixels(f, tile)])
        if not len(points):
            continue
        x0, y0 = (points.min(0) - 5).astype(int)
        x1, y1 = (points.max(0) + 5).astype(int)
        if min(x0, y0) < 30 or max(x1, y1) > SIDE - 30:
            continue
        reference = edges(images[REFERENCE][y0:y1, x0:x1])
        shift = {REFERENCE: (0, 0)}
        for year in YEARS:
            if year == REFERENCE:
                continue
            other = edges(images[year][y0 - reach:y1 + reach, x0 - reach:x1 + reach])
            match = np.fft.irfft2(np.fft.rfft2(other) * np.fft.rfft2(reference, other.shape).conj(), other.shape)
            match = match[:2 * reach + 1, :2 * reach + 1] / reference.size - far * 0.004  # small shifts are likelier
            dy, dx = np.unravel_index(match.argmax(), match.shape)
            shift[year] = (int(dy) - reach, int(dx) - reach)
        result.append((number, (x0, y0, x1, y1), shift))
    pickle.dump(result, open(f"{DATA}panels/align_{tile}.pkl", "wb"))
    print(tile, len(result), "buildings", flush=True)


def network():
    """U-Net on top of MobileNetV2: small enough to learn and run without a graphics card."""
    import tensorflow as tf
    from tensorflow.keras import layers

    base = tf.keras.applications.MobileNetV2(include_top=False, input_shape=(CROP, CROP, 3), weights="imagenet")
    x = base.get_layer("block_16_project").output
    for block, filters in ((13, 128), (6, 64), (3, 48), (1, 32)):
        x = layers.UpSampling2D()(x)
        x = layers.Concatenate()([x, base.get_layer(f"block_{block}_expand_relu").output])
        for _ in range(2):
            x = layers.SeparableConv2D(filters, 3, padding="same", use_bias=False)(x)
            x = layers.ReLU()(layers.BatchNormalization()(x))
    x = layers.UpSampling2D(interpolation="bilinear")(x)
    x = layers.Conv2D(16, 3, padding="same", activation="relu")(x)
    return tf.keras.Model(base.input, layers.Conv2D(1, 1, dtype="float32")(x))


def crop(i, m, v, rng):
    """Random piece of an image, turned, mirrored, with other light and colour. Mostly near a panel."""
    ys, xs = np.where(m if m.any() and rng.random() < 0.8 else v)
    k = rng.integers(len(ys))
    a, b = (int(np.clip(c + rng.integers(-70, 71) - CROP // 2, 0, i.shape[0] - CROP)) for c in (ys[k], xs[k]))
    turn = rng.integers(4)
    i, m, v = (np.rot90(p[a:a + CROP, b:b + CROP], turn) for p in (i, m, v))
    if rng.random() < 0.5:
        i, m, v = i[:, ::-1], m[:, ::-1], v[:, ::-1]
    i = (i.astype(np.float32) - 128) * rng.uniform(0.7, 1.3) + 128 + rng.uniform(-25, 25) + rng.uniform(-12, 12, 3)
    return np.clip(i, 0, 255) / 127.5 - 1, m[..., None].astype(np.float32), v[..., None].astype(np.float32)


def learn(net, draw, steps, rate, seed=0):
    import tensorflow as tf

    optimizer = tf.keras.optimizers.Adam(tf.keras.optimizers.schedules.CosineDecay(rate, steps))
    rng = np.random.default_rng(seed)

    @tf.function
    def step(x, y, v):
        with tf.GradientTape() as tape:
            out = net(x, training=True)
            p = tf.sigmoid(out) * v
            cross = tf.reduce_sum(v * tf.nn.weighted_cross_entropy_with_logits(y, out, 1.5)) / tf.reduce_sum(v)
            overlap = (2 * tf.reduce_sum(p * y) + 1) / (tf.reduce_sum(p) + tf.reduce_sum(v * y) + 1)
            loss = cross + 1 - overlap
        optimizer.apply_gradients(zip(tape.gradient(loss, net.trainable_variables), net.trainable_variables))
        return loss

    for n in range(steps):
        loss = step(*(np.stack(z) for z in zip(*(crop(*draw(rng), rng) for _ in range(16)))))
        if n % 50 == 49:
            print(n + 1, round(float(loss), 3), flush=True)


def french_roofs():
    files = sorted(glob.glob(DATA + "bdappv/*.npz"))

    def draw(rng):
        z = np.load(files[rng.integers(len(files))])
        return z["i"], z["m"], np.ones(z["m"].shape, bool)

    return draw


def train(steps=1500):
    net = network()
    learn(net, french_roofs(), steps, 1e-3)
    net.save_weights(DATA + "panels/base.weights.h5")


def adapt(steps=700):
    spots = np.load(DATA + "panels/spots.npz", allow_pickle=True)
    images, masks, valid = spots["i"], spots["m"], spots["v"]
    groups = [[k for k, m in enumerate(masks) if m.any() == wanted] for wanted in (True, False)]
    french = french_roofs()

    def draw(rng):
        u = rng.random()
        if u < 0.4:
            return french(rng)
        k = rng.choice(groups[0] if u < 0.72 else groups[1])
        return images[k], masks[k], valid[k]

    net = network()
    net.load_weights(DATA + "panels/base.weights.h5")
    learn(net, draw, steps, 3e-4)
    net.save_weights(DATA + "panels/thale.weights.h5")


def find(tile):
    import tensorflow as tf

    roofs = pickle.load(open(DATA + "roofs.pkl", "rb"))
    cover = Image.new("L", (SIDE, SIDE))
    pen = ImageDraw.Draw(cover)
    for number, _, _ in pickle.load(open(f"{DATA}panels/align_{tile}.pkl", "rb")):
        for f in roofs[number]["faces"]:
            pen.polygon(pixels(f, tile), fill=1)
    cover = np.asarray(cover)
    net = network()
    net.load_weights(DATA + "panels/thale.weights.h5")
    run = tf.function(lambda x: tf.sigmoid(net(x, training=False)),
                      input_signature=[tf.TensorSpec((None, CROP, CROP, 3))])
    starts = range(0, SIDE - CROP + 1, 128)
    windows = [(y, x) for y in starts for x in starts
               if cover[max(0, y - 10):y + CROP + 10, max(0, x - 10):x + CROP + 10].any()]
    ramp = np.minimum(np.arange(CROP) + 1, CROP - np.arange(CROP)).clip(0, 40) / 40
    weight = np.outer(ramp, ramp).astype(np.float32)  # overlapping windows fade into each other
    for year in YEARS:
        photo = image(tile, year)
        total = np.zeros((SIDE, SIDE), np.float32)
        weights = np.full((SIDE, SIDE), 1e-6, np.float32)
        for k in range(0, len(windows), 64):
            part = windows[k:k + 64]
            batch = np.stack([photo[y:y + CROP, x:x + CROP] for y, x in part]).astype(np.float32) / 127.5 - 1
            for (y, x), p in zip(part, run(batch).numpy()[..., 0]):
                total[y:y + CROP, x:x + CROP] += p * weight
                weights[y:y + CROP, x:x + CROP] += weight
        Image.fromarray((total / weights * 255).astype(np.uint8)).save(f"{DATA}panels/map_{tile}_{year}.png")
        print(tile, year, "done", flush=True)


def areas(tile):
    """For every building and year: marked area in m2 and highest probability."""
    roofs = pickle.load(open(DATA + "roofs.pkl", "rb"))
    maps = {y: np.asarray(Image.open(f"{DATA}panels/map_{tile}_{y}.png")) for y in YEARS}
    result = {}
    for number, (x0, y0, x1, y1), shift in pickle.load(open(f"{DATA}panels/align_{tile}.pkl", "rb")):
        cover = Image.new("L", (int(x1 - x0), int(y1 - y0)))
        pen = ImageDraw.Draw(cover)
        for f in roofs[number]["faces"]:
            pen.polygon([(x - x0, y - y0) for x, y in pixels(f, tile)], fill=1)
        cover = np.asarray(cover) > 0
        if not cover.any():
            continue
        result[number] = {}
        for year, (dy, dx) in shift.items():
            p = maps[year][y0 + dy:y1 + dy, x0 + dx:x1 + dx][cover]
            result[number][year] = (float((p > 127).sum()) / SCALE**2, float(p.max()) / 255)
    pickle.dump(result, open(f"{DATA}panels/areas_{tile}.pkl", "wb"))
    print(tile, sum(1 for t in result.values() if max(a for a, _ in t.values()) >= 1.5), "buildings with marks", flush=True)


def interval(hits, n, z=1.96):
    """95 % range of a share (Wilson)."""
    p = hits / n
    middle = (p + z * z / 2 / n) / (1 + z * z / n)
    half = z * (p * (1 - p) / n + z * z / 4 / n / n) ** 0.5 / (1 + z * z / n)
    return [round(middle - half, 2), round(middle + half, 2)]


def sums():
    """Sums by year for the whole municipality, and how the finds compare with two random samples labelled before the search."""
    with open(DATA + "roofs.pkl", "rb") as f:
        inside = [r["key"].startswith("15085330") for r in pickle.load(f)]
    parts = [[json.load(open(DATA + f"panels/{kind}{end}.json")) for end in ("", "_rest")] for kind in ("checked", "labels")]
    checked = [b for part in parts[0] for b in part if inside[b["building"]]]
    years = [{"year": int(year),
              "buildings": sum(1 for b in checked if b["area"][k] > 0 and not b["edge"]),  # edge: only the rim of a neighbour's panels
              "area_m2": round(sum(b["area"][k] for b in checked)),
              "centre": {"buildings": sum(1 for b in parts[0][0] if b["area"][k] > 0 and not b["edge"]), "area_m2": round(sum(b["area"][k] for b in parts[0][0]))}}
             for k, year in enumerate(YEARS)]
    samples = {}
    for name, labels, finds in zip(("centre", "rest"), parts[1], parts[0]):
        accepted = {b["building"] for b in finds if b["group"] == "found"}
        late = [b for b in labels if 1 in b["panels"]]
        hits = sum(b["building"] in accepted if name == "rest" else b["candidate"] for b in late)
        samples[name] = {
            "buildings": len(labels), "with_panels": len(late), "among_the_finds": hits, "range_95": interval(hits, len(late)),
            "network_alone": [{"year": int(year),
                               "with_panels": sum(b["panels"][k] == 1 for b in labels), "found": sum(b["panels"][k] == 1 and b["detected"][k] for b in labels),
                               "without_panels": sum(b["panels"][k] == 0 for b in labels), "false_alarms": sum(b["panels"][k] == 0 and b["detected"][k] for b in labels)}
                              for k, year in enumerate(YEARS)]}
    with open(RESULT, "w") as f:
        json.dump({"tiles": sorted({*tiles(), "326405734"}), "years": years, "samples": samples}, f, indent=1)
    print(open(RESULT).read())


if __name__ == "__main__":
    step = sys.argv[1]
    if step in ("align", "find", "areas"):
        for name in tiles():
            {"align": align, "find": find, "areas": areas}[step](name)
    else:
        {"train": train, "adapt": adapt, "sums": sums}[step]()
