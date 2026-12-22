"""Compose the whole pond as one still, wide or tall. Running this file writes both into out/, by day and by night."""

from types import SimpleNamespace

from swans import *

WIDE = SimpleNamespace(
    w=480,
    h=270,
    shore=shoreline(480),
    cattails=((62, 30, 2), (371, 32, 3)),
    ferns=(
        (-4, 26, 0.2, 62),
        (2, 8, 0.55, 58),
        (30, -6, 1.2, 44),
        (486, 20, math.pi - 0.25, 66),
        (480, 0, math.pi - 0.7, 60),
        (440, -8, math.pi - 1.15, 46),
        (250, -10, 1.3, 34),
        (212, -10, 1.75, 32),
    ),
    rocks=(
        (30, 262, 92, 52, 0.9),
        (98, 276, 70, 36, 0.5),
        (452, 258, 96, 58, 0.95),
        (388, 276, 72, 36, 0.5),
        (4, 240, 44, 34, 0.6),
    ),
    pads=(
        (96, 120, 9, 0.6, 0),
        (113, 113, 6, 2, 1),
        (84, 131, 5, 4, 2),
        (122, 124, 4, 1, 0),
        (356, 108, 8, 2.4, 0),
        (372, 115, 11, 0.9, 0),
        (392, 107, 6, 3.6, 1),
        (351, 120, 4, 0.2, 2),
        (405, 118, 4, 5, 0),
        (52, 186, 19, 0.5, 0),
        (86, 198, 12, 2.2, 1),
        (30, 206, 11, 3.7, 0),
        (74, 212, 7, 5.4, 2),
        (104, 187, 6, 1, 0),
        (112, 205, 4, 3, 0),
        (18, 176, 6, 1.2, 2),
        (420, 170, 14, 2.5, 0),
        (447, 181, 17, 0.8, 0),
        (398, 182, 7, 4, 1),
        (462, 162, 8, 3.4, 2),
        (434, 196, 7, 1.2, 0),
        (205, 96, 4, 1, 1),
        (214, 99, 3, 2, 0),
        (255, 232, 8, 0.8, 0),
        (271, 239, 5, 2.6, 1),
        (243, 240, 4, 4, 2),
        (141, 221, 13, 2.8, 0),
        (164, 229, 8, 0.9, 1),
        (121, 230, 6, 4.4, 0),
        (176, 221, 4, 1.8, 2),
        (338, 229, 15, 0.6, 0),
        (383, 228, 7, 3.2, 1),
        (314, 236, 6, 2, 2),
        (359, 221, 5, 5.2, 0),
        (203, 234, 9, 3.9, 0),
        (219, 228, 4, 0.7, 1),
    ),
    lotuses=((42, 172, 0, 9), (441, 166, 1, 17), (366, 102, 0, 5), (330, 216, 0, 30)),
)
# for phones held upright
TALL = SimpleNamespace(
    w=240,
    h=400,
    shore=shoreline(240),
    cattails=((72, 28, 2), (164, 32, 3)),
    ferns=(
        (-4, 26, 0.2, 52),
        (2, 6, 0.55, 54),
        (26, -8, 1.2, 42),
        (246, 20, math.pi - 0.25, 56),
        (240, 0, math.pi - 0.7, 54),
        (208, -10, math.pi - 1.15, 42),
        (122, -10, 1.4, 32),
    ),
    rocks=(
        (22, 392, 84, 52, 0.9),
        (78, 406, 60, 36, 0.5),
        (218, 388, 88, 56, 0.95),
        (164, 406, 60, 36, 0.5),
        (4, 368, 40, 34, 0.6),
    ),
    pads=(
        (58, 124, 8, 0.6, 0),
        (73, 117, 5, 2, 1),
        (47, 133, 5, 4, 2),
        (186, 112, 10, 0.9, 0),
        (202, 105, 5, 3.6, 1),
        (172, 118, 4, 0.2, 2),
        (30, 214, 16, 0.5, 0),
        (58, 224, 10, 2.2, 1),
        (24, 234, 8, 3.7, 0),
        (47, 238, 5, 5.4, 2),
        (208, 284, 16, 0.8, 0),
        (184, 295, 8, 4, 1),
        (222, 264, 8, 3.4, 2),
        (199, 306, 6, 1.2, 0),
        (60, 346, 13, 2.8, 0),
        (83, 355, 7, 0.9, 1),
        (43, 357, 6, 4.4, 0),
        (150, 361, 9, 0.8, 0),
        (166, 367, 5, 2.6, 1),
        (120, 97, 4, 1, 1),
        (129, 100, 3, 2, 0),
    ),
    lotuses=((21, 200, 0, 6), (200, 270, 1, 10), (180, 99, 0, 3)),
)


def put(im, sp, x, y, wl=30, refl=True, ref_h=0.62, seed=1, flip=False):
    """x,y = waterline centre-left anchor"""
    if flip:
        sp = sp[:, ::-1]
    a = np.array(im)
    h, w = sp.shape
    H, W = a.shape
    if refl:
        rs = np.random.RandomState(seed)
        off = 0
        for j in range(int(wl * ref_h)):
            sy = wl - 1 - int(j / ref_h)
            if j % 2 == 0:
                off = int(round((rs.rand() - 0.5) * (1.5 + j * 0.28)))
            if j > 3 and rs.rand() < 0.10 + j * 0.012:
                continue
            yy = y + j + 1
            for i in range(w):
                xx = x + i + off
                if sp[sy, i] != 255 and 0 <= xx < W and 0 <= yy < H and a[yy, xx] <= I["line2"]:
                    v = sp[sy, i]
                    br = v in (I["s4"], I["s3"], I["ok"], I["oh"])
                    a[yy, xx] = (
                        I["line1"]
                        if (br and j < 6)
                        else (I["w4"] if br and a[yy, xx] < I["w4"] else (I["line1"] if br else I["w1"]))
                    )
    for j in range(h):
        if refl and j > wl:
            break
        for i in range(w):
            if sp[j, i] != 255 and 0 <= y - wl + j < H and 0 <= x + i < W:
                a[y - wl + j, x + i] = sp[j, i]
    im.paste(Image.fromarray(a))


def rings(im, cx, cy, seed, rs=(16, 24, 33), k=0.36):
    for n, r in enumerate(rs):
        waterline(im, cx, cy, r, r * k, seed + n, "line2" if n < 1 else "line1", gap=0.47 + 0.05 * n)


def iswater(v):
    return v <= I["line2"]


def over(a, sp, x=0, y=0):
    h, w = sp.shape
    cell = a[y : y + h, x : x + w]
    cell[sp != 255] = sp[sp != 255]


def blank(s):
    return Image.new("L", (s.w, s.h), I["deep"])


def split_foam(im):
    a = np.array(im)
    foam = np.where(iswater(a) & (a != I["deep"]), a, 255).astype(np.uint8)
    return np.where(iswater(a), 255, a).astype(np.uint8), foam


def far_bank(s, rnd):
    W, shore = s.w, s.shore
    im = blank(s)
    d = ImageDraw.Draw(im)
    d.polygon([(0, 0)] + [(x, int(shore[x]) - 3) for x in range(W)] + [(W, 0)], fill=I["f0"])
    for lay, (c, h, n, l) in enumerate((("f1", None, 170, 30), ("f2", None, 120, 26), ("f3", "f4", 34, 22))):
        for _ in range(n * W // 480):
            x = rnd.uniform(-10, W + 10)
            b = shore[int(min(W - 1, max(0, x)))]
            y = rnd.uniform(-8 + lay * 8, b - 16 - 0 * lay)
            if lay == 2 and 130 < x * 480 / W < 330 and rnd.random() < 0.6:
                continue
            blade(
                d,
                x,
                y,
                rnd.uniform(0.1, math.pi - 0.1) + (0 if lay else 0),
                rnd.uniform(0.6, 1.1) * l,
                rnd.uniform(4, 7),
                c,
                h if rnd.random() < 0.6 else None,
                0.35,
            )
    a = np.array(im)
    a[np.arange(s.h)[:, None] >= shore - 3] = I["deep"]
    im = Image.fromarray(a)
    # shoreline rocks
    x = -8
    k = 0
    while x < W + 10:
        w = rnd.uniform(34, 64)
        h = w * rnd.uniform(0.48, 0.66)
        cx = x + w / 2
        b = shore[int(min(W - 1, max(0, cx)))]
        rock(im, cx, b - h * 0.30, w, h, 200 + k, rnd.choice((0.35, 0.6, 0.95)))
        x += w * 0.78
        k += 1
    a = np.array(im)
    for x in range(W):  # foam line where rock meets water
        ys = [y for y in range(20, 120) if iswater(a[y, x]) and not iswater(a[y - 1, x])]
        if ys:
            y = ys[-1]
            n = vnoise(np.array([x / 9.0]), np.array([1.0]), 77)[0]
            a[y, x] = I["abyss"]
            if n > 0.3:
                a[y + 1, x] = I["line2"] if n > 0.52 else I["line1"]
            if n > 0.7:
                a[y + 2, x] = I["line1"]
    im = Image.fromarray(a)
    for x, _, _ in s.cattails:
        waterline(im, x, int(shore[x]) + 6, 8, 2.4, x, gap=0.2)
    return split_foam(im)


# how far the tip leans in each frame, in pixels, the middle one is the still
LEANS = (-2, -1, 0, 1, 2)


def cattail(d, rnd, lean, x, y, h, n):
    for i in range(n + 3):
        q = -math.pi / 2 + rnd.uniform(-0.55, 0.55) + lean / h
        blade(
            d,
            x + rnd.uniform(-3, 3),
            y,
            q,
            h * rnd.uniform(0.5, 0.95),
            3,
            "f3",
            "f4" if i % 2 else None,
            0.12,
        )
    for i in range(n):
        tx = x + (i - (n - 1) / 2) * 7 + rnd.uniform(-2, 2) + lean
        ty = y - h * rnd.uniform(0.9, 1.15)
        d.line([(x + i - 1, y), (tx, ty)], fill=I["f4"])
        d.rectangle([tx - 1, ty - 9, tx + 1, ty], fill=I["c1"])
        d.line([(tx + 1, ty - 8), (tx + 1, ty)], fill=I["c0"])
        d.line([(tx - 1, ty - 8), (tx - 1, ty - 4)], fill=I["c2"])
        d.line([(tx, ty - 12), (tx, ty - 10)], fill=I["oh"])


def hanging_fern(d, rnd, lean, x, y, q, l):
    fern(d, x, y, q - lean / l, l, ("f4", "f3", "f5") if l > 50 else ("f3", "f2", "f4"))


def plants(s, rnd):
    """every frame of each cattail and fern, back to front"""
    drawn = []
    cattails = [(x, int(s.shore[x]) + 6, h, n) for x, h, n in s.cattails]
    for draw_plant, spots in ((cattail, cattails), (hanging_fern, s.ferns)):
        for spot in spots:
            state = rnd.getstate()
            frames = []
            for lean in LEANS:
                rnd.setstate(state)
                im = Image.new("L", (s.w, s.h), 255)
                draw_plant(ImageDraw.Draw(im), rnd, lean, *spot)
                frames.append(np.array(im))
            drawn.append(frames)
    return drawn


def still(frames):
    return frames[LEANS.index(0)]


def near_bank(s):
    im = blank(s)
    for i, (x, y, w, h, m) in enumerate(s.rocks):
        rock(im, x, y, w, h, 400 + i, m)
    a = np.array(im)
    for x in range(s.w):
        for y in range(150, s.h):
            if I["r0"] <= a[y, x] <= I["m3"] and iswater(a[y - 1, x]):
                n = vnoise(np.array([x / 7.0]), np.array([y / 7.0]), 78)[0]
                if n > 0.35:
                    a[y - 1, x] = I["line2"] if n > 0.55 else I["line1"]
                break
    return split_foam(a)


def front_grass(s, rnd):
    W, H = s.w, s.h
    k = W / 480
    im = Image.new("L", (W, H), 255)
    d = ImageDraw.Draw(im)
    for lay, (c, h, n) in enumerate((("f1", None, 60), ("f2", "f3", 52), ("f3", "f4", 46), ("f4", "f5", 22))):
        for _ in range(round(n * k)):
            t = rnd.random()
            x = rnd.uniform(-5, 130 * k) if rnd.random() < 0.5 else rnd.uniform(355 * k, W + 5)
            edge = min(x, W - x) / (130 * k)
            blade(
                d,
                x,
                H + 4,
                -math.pi / 2 + rnd.uniform(-0.5, 0.5),
                rnd.uniform(0.55, 1) * (44 - lay * 6) * (1.1 - 0.75 * edge),
                rnd.uniform(2.6, 4.4),
                c,
                h if rnd.random() < 0.6 else None,
                0.16,
            )
    return np.array(im)


def tall_grass(s):
    W, H = s.w, s.h
    rnd = random.Random(13)
    im = Image.new("L", (W, H), 255)
    d = ImageDraw.Draw(im)
    for lay, (c, h, n) in enumerate((("f1", None, 110), ("f2", "f3", 90), ("f3", "f4", 80), ("f4", "f5", 34))):
        for _ in range(n * W // 480):
            x = W * rnd.betavariate(0.45, 0.45)
            corner = math.exp(-((min(x, W - x) / 34) ** 2))
            blade(
                d,
                x,
                H + 4,
                -math.pi / 2 + rnd.uniform(-0.4, 0.4),
                rnd.uniform(0.6, 1) * (54 + 66 * corner - lay * 7),
                rnd.uniform(3, 5),
                c,
                h if rnd.random() < 0.6 else None,
                0.16,
            )
    return np.array(im)


LOTUS_KEY = {"1": "k1", "2": "k2", "3": "k3", "y": "ye"}
PETAL = np.array([[I["k3"], I["k2"]]], np.uint8)
FIREFLY = (
    ("m",),
    (".m.", "mym", ".m."),
    ("..m..", ".mym.", "myyym", ".mym.", "..m.."),
)
FIREFLY_KEY = {".": 255, "m": I["m3"], "y": I["ye"]}


def pads(s, im):
    d = ImageDraw.Draw(im)
    for p in s.pads:
        pad(d, *p)
    for x, y, f, _ in s.lotuses:
        stamp(im, LOTUS, LOTUS_KEY, x, y, f)


def swans(s, im):
    if s is TALL:
        rings(im, 128, 178, 3, (25, 35, 46))
        rings(im, 104, 272, 8, (25, 34, 46))
        put(im, black(swim()), 107, 180, seed=7, flip=True)
        put(im, swim(), 82, 274, seed=2)
        return
    rings(im, 228, 166, 3, (25, 35, 46, 58))
    rings(im, 322, 140, 8, (25, 34))
    rings(im, 170, 136, 12, (23, 31))
    rings(im, 316, 212, 20, (17, 25, 34, 44))
    # wake
    put(im, sleep(), 150, 136, seed=5)
    put(im, black(swim()), 301, 140, seed=7, flip=True)
    put(im, swim(), 206, 168, seed=2)
    put(im, dunk(), 296, 212, seed=9, ref_h=0.4)
    a = np.array(im)
    for x, y in ((292, 205), (289, 200), (336, 201), (339, 206), (333, 196), (296, 197)):
        a[y, x] = I["s4"]
    im.paste(Image.fromarray(a))
    for cx, cy in ((150, 232), (262, 118)):
        rings(im, cx, cy, cx, (4, 8, 13))


def petals(rnd, a):
    H, W = a.shape
    spots = []
    for _ in range(60):
        x, y = rnd.randint(0, W - 3), rnd.randint(72, H - 10)
        if iswater(a[y, x]) and iswater(a[y, x + 1]):
            over(a, PETAL, x, y)
            spots.append((x, y))
    return spots


def layers(s, rnd):
    far, foam = far_bank(s, rnd)
    swaying = plants(s, rnd)
    near, near_foam = near_bank(s)
    over(foam, near_foam)
    return {"foam": foam, "far-bank": far, "near-bank": near, "front-grass": front_grass(s, rnd)}, swaying


def build(s, lines=True):
    rnd = random.Random(4)
    parts, swaying = layers(s, rnd)
    a = water(s, lines=lines)
    over(a, parts["foam"])
    over(a, parts["far-bank"])
    for frames in swaying:
        over(a, still(frames))
    im = Image.fromarray(a)
    pads(s, im)
    swans(s, im)
    a = np.array(im)
    over(a, parts["near-bank"])
    if s is WIDE:
        im = Image.fromarray(a)
        put(im, walk(), 408, 240, wl=36, refl=False)
        a = np.array(im)
    over(a, parts["front-grass"])
    petal_spots = petals(rnd, a)
    grass = tall_grass(s)
    over(grass, parts["front-grass"])
    parts["front-grass"] = grass
    over(a, grass)
    return a, parts, swaying, petal_spots


if __name__ == "__main__":
    from pathlib import Path

    out = Path(__file__).parent / "out"
    out.mkdir(exist_ok=True)
    for file, s in (("pond", WIDE), ("pond-tall", TALL)):
        scene, *_ = build(s)
        for k, name in enumerate(("day", "night")):
            img = Image.fromarray(pal(k)[scene])
            img.resize((s.w * 4, s.h * 4), Image.NEAREST).save(out / f"{file}-{name}.png")
