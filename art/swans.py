"""Swan sprites. Each pose is drawn at 8x, then reduced to pixels by majority vote. 255 means transparent."""

from draw import *

S = 8  # drawing scale


class Spr:
    def __init__(s, w, h):
        s.w, s.h = w, h
        s.im = Image.new("L", (w * S, h * S), 255)
        s.d = ImageDraw.Draw(s.im)

    def poly(s, p, c):
        s.d.polygon([(x * S, y * S) for x, y in p], fill=I[c])

    def curve(s, ctrl, c):  # closed catmull-rom
        n = len(ctrl)
        o = []
        for i in range(n):
            p0, p1, p2, p3 = [ctrl[(i + k - 1) % n] for k in range(4)]
            for t in np.linspace(0, 1, 10, endpoint=False):
                o.append(
                    tuple(
                        0.5
                        * (
                            (2 * p1[k])
                            + (-p0[k] + p2[k]) * t
                            + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
                            + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t**3
                        )
                        for k in (0, 1)
                    )
                )
        s.poly(o, c)

    def tube(s, pts, wf, c):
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
        s.poly(L + R[::-1], c)

    def oval(s, x, y, rx, ry, c):
        s.d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill=I[c])

    def done(s, px={}):
        a = np.array(s.im).reshape(s.h, S, s.w, S).transpose(0, 2, 1, 3).reshape(s.h, s.w, -1)
        o = np.full((s.h, s.w), 255, np.uint8)
        for y in range(s.h):
            for x in range(s.w):
                v, c = np.unique(a[y, x], return_counts=True)
                if (a[y, x] == 255).mean() < 0.5:
                    k = v != 255
                    o[y, x] = v[k][np.argmax(c[k])]
        for (x, y), c in px.items():
            o[y, x] = 255 if c is None else I[c]
        return o


def cub(p, n=26):
    return [
        tuple(
            (1 - t) ** 3 * p[0][k]
            + 3 * (1 - t) ** 2 * t * p[1][k]
            + 3 * (1 - t) * t * t * p[2][k]
            + t**3 * p[3][k]
            for k in (0, 1)
        )
        for t in np.linspace(0, 1, n)
    ]


def wing(s, ox=0, oy=0):
    s.curve(
        [
            (14 + ox, 20 + oy),
            (17 + ox, 15.6 + oy),
            (24 + ox, 14.2 + oy),
            (31 + ox, 15 + oy),
            (38.5 + ox, 12.2 + oy),
            (36 + ox, 17 + oy),
            (30 + ox, 21.5 + oy),
            (21 + ox, 23.6 + oy),
        ],
        "s3",
    )
    s.curve(
        [
            (14.6 + ox, 19 + oy),
            (18 + ox, 15.6 + oy),
            (24 + ox, 14.2 + oy),
            (31 + ox, 15 + oy),
            (37.6 + ox, 12.7 + oy),
            (32 + ox, 16.8 + oy),
            (24 + ox, 18.2 + oy),
            (17 + ox, 20 + oy),
        ],
        "s4",
    )
    for a, b, c_ in (((19, 20.4), (27, 20), (35.5, 15.2)), ((21, 22.6), (28, 21.8), (33.5, 18.2))):
        s.tube(bez(*[(q[0] + ox, q[1] + oy) for q in (a, b, c_)]), lambda t: 0.95, "s2")


def body(s, bot=30):
    s.curve(
        [
            (9.2, 23),
            (11, 19.2),
            (18, 17),
            (28, 17),
            (35, 16),
            (39, 13.6),
            (37.4, 20),
            (33, 26.5),
            (27, bot + 0.6),
            (16, bot + 0.8),
            (10.6, 28),
        ],
        "s2",
    )
    s.curve(
        [
            (9.2, 23),
            (11, 19.2),
            (18, 17),
            (28, 17),
            (33, 18),
            (30, 23.5),
            (23, 26.4),
            (15, 26.8),
            (10.6, 26.2),
        ],
        "s3",
    )
    s.curve([(9.4, 22.6), (11.4, 19), (16, 18), (17, 21), (14, 24.4), (10.8, 24.8)], "s4")
    s.poly(
        [(12, 28.4), (20, 29.2), (30, 26.6), (33.6, 23.4), (31, 28.6), (26, bot + 0.4), (15, bot + 0.4)], "s1"
    )


def head(s, x, y):
    s.poly([(x - 2.2, y - 1.4), (x - 7, y + 2), (x - 6.8, y + 3.4), (x - 1.4, y + 2.6)], "ok")
    s.poly([(x - 2.2, y - 1.4), (x - 6.6, y + 1.8), (x - 3, y + 1)], "oh")
    s.oval(x + 0.4, y + 0.2, 3.1, 2.7, "s4")
    s.poly([(x - 0.2, y + 1.6), (x + 3.4, y + 0.6), (x + 2.4, y + 2.8), (x - 0.4, y + 3)], "s2")
    s.poly(
        [(x - 3, y - 1.7), (x - 1, y - 1.2), (x + 0.6, y - 0.6), (x - 1, y + 0.6), (x - 2.6, y + 1.2)], "blk"
    )


def swim():
    s = Spr(42, 32)
    body(s)
    n = cub([(13, 24.5), (4.5, 17), (17.5, 13), (11.6, 5.6)])
    s.tube(n, lambda t: 6.4 - 3.2 * min(1, t * 1.5), "s4")
    s.tube([(x + 1.5 - (0.9 * i / len(n)), y + 0.5) for i, (x, y) in enumerate(n)][3:-2], lambda t: 1.7, "s2")
    wing(s)
    head(s, 10.6, 5)
    return s.done()


def sleep():
    s = Spr(42, 32)
    body(s)
    s.tube(cub([(12.6, 24.5), (6.5, 18.5), (9.5, 11.5), (17, 12.8)]), lambda t: 5.8 - 1.6 * t, "s4")
    s.tube(cub([(14.6, 23.5), (9.8, 18.5), (11.4, 14.4), (16.6, 15)]), lambda t: 1.5, "s2")
    wing(s, 1, 0.4)
    s.oval(18.8, 13.4, 3.7, 2.7, "s4")
    s.poly([(15.4, 14.6), (22, 14.8), (20, 16.4), (16.4, 16)], "s2")
    s.poly([(21.6, 13), (25.4, 15), (21, 16)], "ok")
    return s.done({(19, 13): "blk", (20, 13): "blk"})


def dunk():
    s = Spr(42, 32)
    s.curve(
        [
            (9.6, 31),
            (10, 25),
            (14, 18.6),
            (21, 14.6),
            (26.5, 11),
            (31, 5.4),
            (32.4, 12),
            (33, 21),
            (31.6, 31),
        ],
        "s2",
    )
    s.curve(
        [
            (10, 31),
            (10.4, 25),
            (14.2, 19),
            (21, 15),
            (26.6, 11.4),
            (30.6, 6.4),
            (29.6, 13),
            (25, 20),
            (22, 31),
        ],
        "s4",
    )
    s.curve([(17, 23), (23, 15.4), (28.6, 10.4), (30.8, 6.2), (31, 13), (28, 20), (22, 24.6)], "s3")
    s.poly([(25, 30.6), (30, 24), (32.6, 15), (33, 22), (31.6, 30.6)], "s1")
    s.poly([(31.6, 24.4), (35, 21.6), (38.4, 21), (36.8, 23.4), (38, 25.4), (34.6, 25.4), (31.6, 27.4)], "b1")
    for p in (((17, 28), (20, 21.6), (27, 17)), ((21.6, 28.6), (24.6, 23.4), (29.4, 18))):
        s.tube(bez(*p), lambda t: 0.95, "s2")
    return s.done()


def walk():
    s = Spr(42, 40)
    body(s, 29)
    n = cub([(13, 24), (5, 16.5), (16.5, 12), (11.6, 5.4)])
    s.tube(n, lambda t: 6.4 - 3.2 * min(1, t * 1.5), "s4")
    s.tube([(x + 1.5 - (0.9 * i / len(n)), y + 0.5) for i, (x, y) in enumerate(n)][3:-2], lambda t: 1.7, "s2")
    wing(s)
    head(s, 10.6, 5)
    s.poly([(18, 29.6), (19.8, 29.8), (17.4, 36), (18.4, 37.6), (12.6, 37.8), (15.6, 35.8)], "b1")
    s.poly([(24, 29.4), (25.8, 29.2), (28, 34.4), (29.6, 36.6), (24.6, 36.4), (26.4, 34.6)], "b0")
    return s.done()


def recolor(sp, m):
    lut = np.arange(256, dtype=np.uint8)
    for a, b in m.items():
        lut[I[a]] = I[b]
    return lut[sp]


BLACK = {"s4": "b2", "s3": "b1", "s2": "b0", "s1": "b0", "blk": "red", "ok": "red", "oh": "red"}


def black():
    o = recolor(swim(), BLACK)
    o[5, 10] = I["ye"]
    o[7:9, 6] = I["s4"]
    return o


if __name__ == "__main__":
    from pathlib import Path

    out = Path(__file__).parent / "out"
    out.mkdir(exist_ok=True)
    poses = [swim(), sleep(), dunk(), walk(), black()]
    sheet = np.full((44, 43 * len(poses)), I["w2"], np.uint8)
    for i, s in enumerate(poses):
        cell = sheet[2 : 2 + s.shape[0], 1 + i * 43 : 1 + i * 43 + 42]
        cell[s != 255] = s[s != 255]
    img = Image.fromarray(pal(0)[sheet])
    img.resize((img.width * 7, img.height * 7), Image.NEAREST).save(out / "swans.png")
