"""Shared palette, noise, water and plant drawing. Every image is an array of palette indices, never RGB."""

import numpy as np
import math
import random
from PIL import Image, ImageDraw

# ---------- palette: (name, day, night) ----------
P = [
    ("abyss", "#0f3b3f", "#081420"),
    ("deep", "#17544f", "#0c1f2e"),
    ("w1", "#216b63", "#11293a"),
    ("w2", "#2c8077", "#163447"),
    ("w3", "#3a958a", "#1c4155"),
    ("w4", "#4fa99a", "#255064"),
    ("line1", "#74c6b2", "#3b7285"),
    ("line2", "#c4eedb", "#8fc0c6"),
    ("r0", "#25241f", "#0d1218"),
    ("r1", "#40392e", "#1a2029"),
    ("r2", "#62553f", "#2a323c"),
    ("r3", "#8a7753", "#414b53"),
    ("r4", "#b59d6c", "#66716f"),
    ("m0", "#2b471f", "#14261f"),
    ("m1", "#496a25", "#21392a"),
    ("m2", "#73912f", "#3a5534"),
    ("m3", "#a9bf48", "#667a42"),
    ("f0", "#0d2b28", "#070f17"),
    ("f1", "#17432f", "#0c1c22"),
    ("f2", "#28643a", "#14302f"),
    ("f3", "#478c3c", "#20483a"),
    ("f4", "#7cb646", "#3c6b46"),
    ("f5", "#bcdb62", "#7c9c5c"),
    ("c0", "#54251f", "#33181c"),
    ("c1", "#8a4335", "#5c2b2a"),
    ("c2", "#b8674a", "#8a4634"),
    ("p0", "#24532c", "#10292a"),
    ("p1", "#3f7d30", "#1c4438"),
    ("p2", "#66a53a", "#2f6148"),
    ("p3", "#9bcd50", "#5a8c5e"),
    ("ol", "#8f8c30", "#6a5526"),
    ("s0", "#4f7780", "#283f53"),
    ("s1", "#8badb2", "#425e73"),
    ("s2", "#bfd2cf", "#6a879a"),
    ("s3", "#e6ecdf", "#95aebb"),
    ("s4", "#fffdf2", "#bfd0d5"),
    ("ok", "#d96c2c", "#ab5129"),
    ("oh", "#f5a34a", "#cf7f3d"),
    ("blk", "#1d2228", "#0a0d13"),
    ("b0", "#15191f", "#070a10"),
    ("b1", "#272d36", "#151b26"),
    ("b2", "#3f4854", "#273243"),
    ("b3", "#667280", "#465870"),
    ("red", "#d23b3b", "#d8453a"),
    ("k1", "#d2688f", "#b3453a"),
    ("k2", "#f2a3b9", "#dd6a35"),
    ("k3", "#ffdfe4", "#f5a04a"),
    ("ye", "#ffd65a", "#ffd06a"),
    ("page", "#f4f0e2", "#4b565f"),
]
I = {n: i for i, (n, _, _) in enumerate(P)}


def pal(k):
    return np.array([[int(p[k + 1][j : j + 2], 16) for j in (1, 3, 5)] for p in P], np.uint8)


# ---------- noise ----------


def noise_table(seed):
    return np.random.RandomState(seed).rand(256, 256)


def cell_points(seed):
    return np.random.RandomState(seed).rand(64, 64, 2)


def vnoise(x, y, seed):
    r = noise_table(seed)
    xi = np.floor(x).astype(int)
    yi = np.floor(y).astype(int)
    fx = x - xi
    fy = y - yi
    fx = fx * fx * (3 - 2 * fx)
    fy = fy * fy * (3 - 2 * fy)

    def a(i, j):
        return r[(yi + j) & 255, (xi + i) & 255]

    return (a(0, 0) * (1 - fx) + a(1, 0) * fx) * (1 - fy) + (a(0, 1) * (1 - fx) + a(1, 1) * fx) * fy


def fbm(x, y, s, o=3):
    v = 0
    a = 0.5
    t = 0
    for k in range(o):
        v = v + a * vnoise(x * 2**k, y * 2**k, s + k)
        t += a
        a /= 2
    return v / t


def worley(x, y, s):
    g = cell_points(s)
    xi = np.floor(x).astype(int)
    yi = np.floor(y).astype(int)
    d1 = np.full(x.shape, 9.0)
    d2 = np.full(x.shape, 9.0)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            q = g[(yi + j) & 63, (xi + i) & 63]
            d = np.hypot(xi + i + q[..., 0] - x, yi + j + q[..., 1] - y)
            d2 = np.where(d < d1, d1, np.minimum(d2, d))
            d1 = np.minimum(d1, d)
    return d1, d2


# ---------- water ----------
def shoreline(width):
    xs = np.arange(width)
    return (
        58 + 16 * np.abs((xs - 225) / 240.0) ** 2.0 + 5 * np.sin(xs / 37.0) + 3 * np.sin(xs / 13.0 + 1)
    ).astype(int)


def water(scene, t=0, lines=True):
    W, H, shore = scene.w, scene.h, scene.shore
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    xs = np.arange(W)
    dep = (Y + 70) / 200.0  # perspective: far = squashed
    u = (X - W / 2) / dep / 46.0
    v = np.log(dep) * 7.6
    base = fbm(u * 0.75 + t * 0.1, v * 2.0, 3, 3)
    img = np.full((H, W), I["w2"], np.uint8)
    tone = base + (Y - 120) / (H / 0.3)
    for th, n in ((0.40, "w1"),):
        img[tone < th] = I[n]
    img[tone > 0.53] = I["w3"]
    img[tone > 0.63] = I["w4"]
    img[tone < 0.33] = I["deep"]
    # treeline reflection hanging off the far bank
    row = ((vnoise(Y / 2.2, Y * 0 + 3, 9) - 0.5) * 9).astype(int)
    xx = np.clip(X + row, 0, W - 1)

    def tri(p, o):
        return 1 - np.abs(((xs + o) / p) % 1 * 2 - 1)

    spike = (
        14
        + 34 * tri(61, 10) ** 1.4 * (0.4 + 0.6 * vnoise(xs / 61.0, xs * 0.0, 5))
        + 22 * tri(37, 4) ** 1.3
        + 8 * tri(17, 0)
    )
    d = Y - shore[xx]
    refl = d < spike[xx] * (0.75 + 0.5 * fbm(X / 7.0, Y / 2.0, 21, 2))
    img[refl] = np.where(base[refl] > 0.5, I["w1"], I["deep"])
    deep = d < spike[xx] * 0.42 * (0.7 + 0.6 * fbm(X / 9.0, Y / 2.0, 22, 2))
    img[deep] = np.where(base[deep] > 0.56, I["deep"], I["abyss"])
    if not lines:
        return img
    # light lines: warped cell edges that thicken, thin and break
    wu = u * 1.05 + (fbm(u * 1.1, v * 1.1, 31, 2) - 0.5) * 1.5 + t * 0.05
    wv = v * 1.25 + (fbm(u * 1.1 + 9, v * 1.1, 33, 2) - 0.5) * 1.5
    d1, d2 = worley(wu, wv, 7)
    e = d2 - d1
    thick = (fbm(u * 0.8, v * 0.9, 41, 2) - 0.40) * 0.22 * np.clip(1.25 - dep * 0.18, 0.6, 1.2)
    l1 = e < thick
    l2 = e < thick * 0.42 - 0.012
    sh = np.roll(np.roll(l1, 2, 0), 1, 1) & ~l1
    dk = {
        I["w4"]: I["w3"],
        I["w3"]: I["w2"],
        I["w2"]: I["w1"],
        I["w1"]: I["deep"],
        I["deep"]: I["abyss"],
        I["abyss"]: I["abyss"],
    }
    lut = np.arange(len(P), dtype=np.uint8)
    for a, b in dk.items():
        lut[a] = b
    img[sh] = lut[img[sh]]
    dim = refl
    img[l1 & ~dim] = I["line1"]
    img[l2 & ~dim] = I["line2"]
    img[l1 & dim] = I["w3"]
    img[l2 & dim] = I["line1"]
    img[l1 & deep] = I["w2"]
    return img


# ---------- drawing helpers ----------


def bez(p0, p1, p2, n=14):
    return [
        (
            (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
        )
        for t in [i / n for i in range(n + 1)]
    ]


def ribbon(d, pts, wf, c):
    L = []
    R = []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        a = pts[max(i - 1, 0)]
        b = pts[min(i + 1, n - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        m = math.hypot(dx, dy) or 1
        w = wf(i / (n - 1)) / 2
        L.append((x - dy / m * w, y + dx / m * w))
        R.append((x + dy / m * w, y - dx / m * w))
    d.polygon(L + R[::-1], fill=c)


def leafw(w):
    return lambda t: max(0.6, w * math.sin(math.pi * min(1, t * 0.86 + 0.14)) ** 0.8)


def blade(d, x, y, ang, ln, w, c, hi=None, droop=0.5):
    ex = x + math.cos(ang) * ln
    ey = y + math.sin(ang) * ln + droop * ln
    mx = x + math.cos(ang) * ln * 0.55
    my = y + math.sin(ang) * ln * 0.75 - droop * ln * 0.1
    pts = bez((x, y), (mx, my), (ex, ey))
    ribbon(d, pts, leafw(w), I[c])
    if hi:
        d.line([(round(a), round(b - (w > 3))) for a, b in pts[2:-2]], fill=I[hi])


def fern(d, x, y, ang, ln, cols, droop=0.45):
    ex = x + math.cos(ang) * ln
    ey = y + math.sin(ang) * ln + droop * ln
    pts = bez((x, y), (x + math.cos(ang) * ln * 0.6, y + math.sin(ang) * ln * 0.95), (ex, ey), int(ln / 5.2))
    n = len(pts)
    for lay in (1, 0):
        for k in range(1, n - 1):
            p, b = pts[k], pts[k + 1]
            th = math.atan2(b[1] - p[1], b[0] - p[0])
            t = k / n
            l = ln * 0.36 * math.sin(math.pi * (t * 0.82 + 0.18)) ** 0.8 + 2
            s = 1 if lay else -1
            s = s * (1 if math.cos(ang) > 0 else -1)
            q = th + s * 0.95
            e = (p[0] + math.cos(q - s * 0.2) * l, p[1] + math.sin(q - s * 0.2) * l + l * 0.22)
            m = (p[0] + math.cos(q) * l * 0.6, p[1] + math.sin(q) * l * 0.5)
            ribbon(d, bez(p, m, e, 6), leafw(3.2), I[cols[1] if lay else cols[0]])
            if not lay and l > 7:
                d.line([(round(x_), round(y_)) for x_, y_ in bez(p, m, e, 6)[1:4]], fill=I[cols[2]])
    d.line([(round(x_), round(y_)) for x_, y_ in pts], fill=I[cols[2]])


def rock(im, cx, cy, w, h, seed, moss=0.5):
    rs = np.random.RandomState(seed)
    n = 11
    ang = np.linspace(0, 2 * np.pi, n, endpoint=False) + rs.rand(n) * 0.35
    pts = []
    for a in ang:
        r = 0.86 + 0.2 * rs.rand()
        c, s = math.cos(a), math.sin(a)
        pts.append(
            (
                cx + w / 2 * r * math.copysign(abs(c) ** 1.0, c),
                cy + h / 2 * r * math.copysign(abs(s) ** 0.75, s) * (1 if s < 0 else 0.8),
            )
        )
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=1)
    M = np.array(m) > 0
    a = np.array(im)
    ys, xs_ = np.nonzero(M)
    if not len(ys):
        return
    k = max(5, int(w * h / 170))
    sx = cx + (rs.rand(k) - 0.5) * w
    sy = cy + (rs.rand(k) - 0.5) * h * 0.95
    D = np.hypot((xs_[:, None] - sx) * 0.8, (ys[:, None] - sy) * 1.25)
    o = np.argsort(D, 1)
    f = o[:, 0]
    r = np.arange(len(ys))
    nh = (sy - cy) / h
    nx = (sx - cx) / w
    lum = 2.35 - nh * 3.4 - nx * 1.3 + (rs.rand(k) - 0.5) * 0.9
    v = lum[f] + (fbm(xs_ / 5.0, ys / 3.0, seed + 5, 2) - 0.5) * 0.9
    top = np.full(im.width, 999)
    np.minimum.at(top, xs_, ys)
    dt = ys - top[xs_]
    v = v + (dt < 2) * 0.8
    q = np.clip(np.round(v), 0, 4).astype(int)
    crack = D[r, o[:, 1]] - D[r, o[:, 0]] < 0.75
    q = np.where(crack, np.maximum(q - 1, 0), q)
    col = np.array([I["r0"], I["r1"], I["r2"], I["r3"], I["r4"]])[q]
    nm = fbm(xs_ / 6.0, ys / 9.0, seed + 50, 3)
    md = dt / h + (nm - 0.5) * 1.3
    ms = md < moss * 0.62 - 0.05
    mv = np.clip(
        np.round(
            2.7 - dt / h * 4 - (xs_ - cx) / w * 1.6 + (fbm(xs_ / 2.4, ys / 1.7, seed + 77, 2) - 0.5) * 3.2
        ),
        0,
        3,
    ).astype(int)
    col = np.where(ms, np.array([I["m0"], I["m1"], I["m2"], I["m3"]])[mv], col)
    a[ys, xs_] = col
    im.paste(Image.fromarray(a))


def waterline(im, cx, cy, rx, ry, seed, c="line2", arc=(0, 360), gap=0.35):
    a = np.array(im)
    rs = np.random.RandomState(seed)
    ph = rs.rand() * 99
    for i in range(int(rx * 7)):
        th = i / (rx * 7) * 2 * math.pi
        dg = math.degrees(th)
        if not arc[0] <= dg <= arc[1]:
            continue
        if vnoise(np.array([th * 3.2 + ph]), np.array([0.5]), seed)[0] < gap:
            continue
        x = int(round(cx + math.cos(th) * rx))
        y = int(round(cy + math.sin(th) * ry))
        if 0 <= x < im.width and 0 <= y < im.height and a[y, x] <= I["line2"]:
            a[y, x] = I[c]
    im.paste(Image.fromarray(a))


def pad(d, x, y, r, rot, kind=0):
    ry = r * 0.52
    c = [("p0", "p1", "p2", "p3"), ("p0", "p0", "p1", "p2"), ("m0", "m1", "ol", "m3")][kind]

    def wedge(ox, oy, k, col):
        pts = [(x + ox, y + oy)] + [
            (x + ox + math.cos(a) * r * k, y + oy + math.sin(a) * ry * k)
            for a in np.linspace(rot + 0.28, rot + 2 * math.pi - 0.28, 30)
        ]
        d.polygon(pts, fill=I[col])

    wedge(2, r * 0.22 + 1, 1, "abyss")
    wedge(0, 1, 1, c[0])
    wedge(0, 0, 1, c[2])
    if r > 5:
        for a in np.linspace(rot + 0.55, rot + 2 * math.pi - 0.55, max(4, int(r * 0.7))):
            d.line([(x, y), (x + math.cos(a) * r * 0.8, y + math.sin(a) * ry * 0.8)], fill=I[c[1]])
        pts = [
            (x + math.cos(a) * (r - 1), y + math.sin(a) * (ry - 0.8))
            for a in np.linspace(math.pi * 1.02, math.pi * 1.72, 16)
        ]
        d.line(pts, fill=I[c[3]], width=1 if r < 11 else 2)
    elif r > 2.5:
        d.line([(x - r * 0.5, y - ry * 0.5), (x + r * 0.2, y - ry * 0.6)], fill=I[c[3]])


LOTUS = [
    "......3......",
    "...3.323.3...",
    "...2332332...",
    ".3.2332332.3.",
    ".32233y33223.",
    "..322yyy223..",
    "...2212122...",
    "....11111....",
]


def stamp(im, rows, key, x, y, flip=False):
    a = np.array(im)
    for j, r in enumerate(rows):
        r = r[::-1] if flip else r
        for i, ch in enumerate(r):
            if ch in key and 0 <= y + j < im.height and 0 <= x + i < im.width:
                a[y + j, x + i] = I[key[ch]]
    im.paste(Image.fromarray(a))
