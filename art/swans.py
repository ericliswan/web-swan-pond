"""Swan sprites. Each pose is drawn at 8x, then reduced to pixels by majority vote. 255 means transparent."""

from draw import *

S = 8  # drawing scale
WATERLINE = 30
NECK = 10  # only head and neck above this row
STRIDE = 4


class Spr:
    def __init__(s, w, h, ox=0, oy=0):
        s.w, s.h, s.ox, s.oy = w, h, ox, oy
        s.im = Image.new("L", (w * S, h * S), 255)
        s.d = ImageDraw.Draw(s.im)

    def poly(s, p, c):
        s.d.polygon([((x + s.ox) * S, (y + s.oy) * S) for x, y in p], fill=I[c])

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
        x, y = x + s.ox, y + s.oy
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


def neck(s, *ctrl):
    n = cub(ctrl)
    s.tube(n, lambda t: 6.4 - 3.2 * min(1, t * 1.5), "s4")
    s.tube([(x + 1.5 - (0.9 * i / len(n)), y + 0.5) for i, (x, y) in enumerate(n)][3:-2], lambda t: 1.7, "s2")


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
    neck(s, (13, 24.5), (4.5, 17), (17.5, 13), (11.6, 5.6))
    wing(s)
    head(s, 10.6, 5)
    return s.done()


def front():
    s = Spr(42, 32)
    s.curve(
        [
            (10.8, 22), (12, 16.8), (16, 14), (21, 15.4), (26, 14), (30, 16.8),
            (31.2, 22), (29, 27.6), (24.6, 30.6), (17.4, 30.6), (13, 27.6),
        ],
        "s2",
    )
    s.curve([(11, 22), (12.2, 17), (16, 14.2), (19.4, 16.4), (18, 22), (14.6, 27)], "s3")
    s.curve([(11, 21.6), (12.2, 17), (16, 14.2), (19, 16), (15.6, 18.6), (12.8, 23)], "s4")
    s.curve([(30.6, 21.6), (29.4, 17.2), (26, 14.4), (23, 16.4), (24, 22), (27.4, 25.6)], "s3")
    s.poly([(13.6, 28), (21, 29.2), (28.4, 28), (24.6, 30.8), (17.4, 30.8)], "s1")
    s.oval(21.2, 22.8, 6, 6.2, "s2")
    s.oval(20.8, 22.6, 5.4, 5.8, "s3")
    s.oval(20, 22, 4.4, 5, "s4")
    for a, b, c in (((12.6, 23), (13.4, 19), (17, 16.4)), ((29.4, 23), (28.6, 19), (25.4, 16.6))):
        s.tube(bez(a, b, c), lambda t: 0.95, "s2")
    neck(s, (20.4, 23.6), (18.8, 17), (22.2, 12), (20.7, 6))
    s.oval(21, 5.2, 3, 2.7, "s4")
    mask = {(x, 5): "blk" for x in (19, 20, 21, 22)} | {(19, 6): "blk", (22, 6): "blk"}
    beak = {(20, y): "oh" for y in (6, 7, 8)} | {(21, y): "ok" for y in (6, 7, 8)} | {(20, 9): "ok", (21, 9): "ok"}
    return s.done(mask | beak)


def back():
    s = Spr(42, 32)
    neck(s, (21, 20), (19, 15), (22.6, 11), (20.7, 5.4))
    s.oval(21, 5.2, 3, 2.7, "s4")
    s.poly([(20, 7.2), (24, 5), (23.6, 7.4), (21, 8.2)], "s2")
    s.curve(
        [
            (10.8, 22), (12, 17), (16, 14.2), (21, 13.2), (26, 14.2), (30, 17),
            (31.2, 22), (29, 27.6), (24.6, 30.6), (17.4, 30.6), (13, 27.6),
        ],
        "s2",
    )
    s.poly([(13, 27), (21, 28.4), (29, 27), (24.6, 30.8), (17.4, 30.8)], "s1")
    s.curve([(31, 21.6), (29.6, 17.2), (26, 14.4), (21, 13.4), (19, 19), (21.6, 27), (27, 25.6)], "s3")
    s.curve([(11, 21.6), (12.2, 17.2), (16, 14.4), (21, 13.4), (24, 17.6), (21, 26.6), (15, 25.6)], "s4")
    for a, b, c in (
        ((13.4, 21), (16, 24.4), (20.4, 26)),
        ((15.4, 18), (17.4, 21.6), (20.6, 23)),
        ((28.6, 21), (26, 24.4), (21.6, 26)),
        ((26.6, 18), (24.6, 21.6), (21.4, 23)),
    ):
        s.tube(bez(a, b, c), lambda t: 0.95, "s2")
    s.poly([(17.4, 24.6), (21, 23), (24.6, 24.6), (21.8, 29), (20.2, 29)], "s4")
    s.poly([(21.4, 23.2), (24.6, 24.6), (21.8, 29), (21.2, 29)], "s3")
    return s.done()


def front_side():
    s = Spr(42, 32)
    s.curve(
        [
            (8.6, 22.6), (10.6, 18.4), (17, 17.4), (25, 15.6), (31, 13.8), (35, 11.2),
            (34.4, 17), (31.4, 23.6), (26, 29.4), (18, 30.9), (11.6, 28.6),
        ],
        "s2",
    )
    s.curve(
        [(8.8, 22.6), (10.8, 18.6), (17, 16.8), (25, 17), (29, 20), (25.4, 25.4), (18, 27.8), (11.4, 27)],
        "s3",
    )
    s.curve([(9, 22.4), (11, 18.8), (16.4, 17.8), (19.6, 21), (17.6, 25.8), (12, 26.2)], "s4")
    s.poly([(11.8, 28.4), (18, 29.4), (26, 27), (30.6, 23.8), (27, 29), (24, 31), (16, 31)], "s1")
    s.curve(
        [
            (17.4, 21.4), (19.8, 16.8), (25, 14.8), (30.4, 14.2),
            (35, 11.2), (33.4, 16.6), (29, 22.4), (22.4, 25),
        ],
        "s3",
    )
    s.curve(
        [(18, 20), (20.2, 16.6), (25, 14.8), (30.4, 14.2), (34.6, 11.4), (30, 16.4), (24.6, 18.6), (20, 21)],
        "s4",
    )
    for a, b, c in (((21.4, 21.4), (27, 20.4), (32.6, 14.8)), ((22.6, 23.8), (27.6, 22.4), (31.4, 17.8))):
        s.tube(bez(a, b, c), lambda t: 0.95, "s2")
    neck(s, (14, 25), (6.4, 18), (18.2, 13), (12.8, 5.8))
    s.poly([(11, 4.6), (8, 7), (7, 9), (8.6, 9.4), (12.4, 7.2)], "ok")
    s.poly([(11, 4.6), (8, 7), (7.4, 8.4), (10.6, 6.6)], "oh")
    s.oval(13, 5.2, 3, 2.7, "s4")
    s.poly([(12.6, 6.8), (16, 5.6), (15, 7.8), (12.8, 8)], "s2")
    s.poly([(9.8, 4), (12.8, 3.8), (13.8, 5), (12, 6.4), (10, 6.4)], "blk")
    return s.done()


def back_side():
    s = Spr(42, 32)
    neck(s, (15, 23), (6.4, 17), (18, 12.4), (12, 5.8))
    s.poly([(10.6, 3.8), (6, 4.4), (5.6, 5.8), (10.6, 6)], "ok")
    s.poly([(10.6, 3.8), (6, 4.4), (9.6, 5.2)], "oh")
    s.oval(12.4, 5.2, 3, 2.7, "s4")
    s.poly([(12, 6.8), (15.4, 5.6), (14.4, 7.8), (12.2, 8)], "s2")
    s.poly([(9.2, 3.8), (11.2, 4.2), (10.6, 6), (9.2, 6)], "blk")
    s.curve(
        [
            (9.4, 21.6), (11.4, 18.2), (17, 15.6), (23, 14.4), (30.6, 17), (36, 13.8),
            (35, 21), (31.8, 27), (26, 30.8), (18, 29.8), (12, 26.6),
        ],
        "s2",
    )
    s.poly([(13, 27), (20, 28), (28, 28), (33.4, 22.6), (31.8, 27), (27, 31), (18, 31)], "s1")
    s.curve([(9.8, 21.4), (11.6, 18.2), (17, 14.8), (21, 17), (20, 22), (14, 25.6)], "s4")
    s.curve([(13, 21.6), (17, 16), (23, 14), (30.6, 17), (36, 14), (33.4, 21), (27, 26), (18, 26.2)], "s3")
    s.curve(
        [(14, 20.6), (17.4, 16), (23, 14), (30.6, 17), (35.6, 14.2), (30, 19.6), (23, 21.2), (17, 23)],
        "s4",
    )
    for a, b, c in (((18.4, 23.2), (26, 23.2), (33.6, 17.6)), ((20, 25.6), (27, 25.4), (32.4, 20.6))):
        s.tube(bez(a, b, c), lambda t: 0.95, "s2")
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


def preen(dip):
    s = Spr(42, 32)
    body(s)
    wing(s)
    n = cub([(13, 24.5), (3 + dip * 0.6, 14 + dip * 0.6), (9, 2 + dip * 1.2), (17.6, 8.4 + dip)])
    s.tube(n, lambda t: 6.2 - 2.8 * min(1, t * 1.5), "s4")
    s.tube([(x + 1.5 - (0.9 * i / len(n)), y + 0.7) for i, (x, y) in enumerate(n)][3:-6], lambda t: 1.5, "s2")
    x, y = 18.6, 9.6 + dip
    s.poly([(x + 0.4, y - 1.6), (x + 5.8, y + 4.4), (x + 5.4, y + 5.8), (x - 0.6, y + 2.4)], "ok")
    s.oval(x, y, 3, 2.7, "s4")
    s.poly([(x - 2.6, y + 1.4), (x + 0.6, y + 1.8), (x - 0.4, y + 3), (x - 2.4, y + 2.6)], "s2")
    return s.done({(20, 9 + dip): "blk", (21, 10 + dip): "blk"})


def dip():
    s = Spr(42, 32)
    body(s)
    wing(s)
    n = cub([(14, 23.5), (7.5, 12), (1.5, 13.5), (4.6, 32)])
    s.tube(n, lambda t: 6.2 - 2.4 * min(1, t * 1.5), "s4")
    s.tube([(x + 1.4, y + 0.9) for x, y in n][4:], lambda t: 1.5, "s2")
    o = s.done()
    o[WATERLINE + 1 :] = 255
    return o


def dunk(kick=0):
    s = Spr(42, 32)
    foot = [(30.6, 25), (34.2, 22.2), (37.6, 20.2), (36.8, 22.8), (38.6, 24.6), (35, 25.2), (31, 27.8)]
    s.poly([(x, y - kick * (x - 30) / 3) for x, y in foot], "b1")
    s.oval(21, 24.6, 12, 11.2, "s2")
    s.oval(20, 24.2, 10.9, 10.7, "s3")
    s.oval(17.4, 21.8, 7.6, 7.6, "s4")
    s.poly([(17, 15), (19.4, 9.4), (22.6, 5), (23, 8), (26, 6.6), (25.4, 9.8), (27.6, 10.8), (25.6, 16.4)], "s3")
    s.poly([(17, 15), (19.4, 9.4), (22.6, 5), (22.8, 9.4), (21, 16.4)], "s4")
    s.poly([(24.6, 17), (25.4, 12), (27.6, 10.8), (27, 16.8)], "s2")
    for x, y, w in ((24.4, 18.6, 3), (19.6, 23, 2.8), (26.6, 23.6, 2.8), (14.4, 27, 2.6), (21.6, 27.8, 2.8)):
        s.tube(bez((x - w, y - 0.8), (x, y + 1.8), (x + w, y - 0.8)), lambda t: 1, "s2")
    s.poly([(22, 31), (29, 27.6), (32.6, 26), (32, 31)], "s1")
    o = s.done()
    o[WATERLINE + 1 :] = 255
    return o


RAISED = {
    "up": ((15.6, 20.5), (14, 9), (21.5, -1), [(28, -11), (32, -7.6), (34.4, -2.6), (35, 3.4), (34.4, 9.4), (32, 15.4)]),
    "half": ((15.6, 20.5), (16.6, 11), (26, 5), [(38.6, -1.6), (40, 2.6), (40, 7), (38.4, 11.4), (36, 15), (33, 17.4)]),
    "level": ((15.6, 20), (15, 25), (22, 28.4), [(36.6, 36), (38, 33.4), (38.4, 30.8), (37.6, 28.2), (36, 26), (33, 24.2)]),
    "down": ((15.6, 20), (14.6, 26), (20, 32.4), [(28.4, 41.6), (31, 39), (32.6, 35.8), (33.4, 32), (33.6, 28.4), (33, 24.6)]),
}


def raised(s, name, ox=0, oy=0, far=False):
    """An open wing: feathers fanned out from the front edge, which runs from the shoulder to the wrist."""
    s.ox, s.oy = s.ox + ox, s.oy + oy
    root, bend, wrist, tips = RAISED[name]
    arm = bez(root, bend, wrist)
    for n, (x, y) in reversed(list(enumerate(tips))):
        bx, by = arm[-1 - n * (len(arm) - 1) // len(tips)]
        feather = bez((bx, by), ((bx + x) / 2 - 1, (by + y) / 2 - 1), (x, y))
        s.tube([(a + 0.6, b + 0.9) for a, b in feather], lambda t: 7 - 4 * t, "s1" if far else "s2")
        s.tube(feather, lambda t: 6.4 - 4.2 * t, "s2" if far else "s3")
    s.tube(arm + bez(wrist, wrist, tips[0])[1:-6], lambda t: 5.6 - 2.6 * t, "s3" if far else "s4")
    s.ox, s.oy = s.ox - ox, s.oy - oy


def land(i):
    """Coming down with the wings up and the feet out in front, then folding them once it is in."""
    s = Spr(42, 46, 0, 14)
    name = ("up", "half")[i]
    raised(s, name, -4, -0.6, far=True)
    if i == 0:
        s.poly([(17, 27), (20, 28), (12.4, 31.4), (7.4, 31.2), (7, 29.6), (11.6, 30)], "b1")
        body(s, 29)
    else:
        body(s)
    neck(s, (13, 24.5), (4.5, 17), (17.5, 13), (11.6, 5.6))
    raised(s, name)
    head(s, 10.6, 5)
    return s.done()


def fly(i):
    """Taking off and flying, with the neck stretched out. The wings go from up to down."""
    s = Spr(64, 60, 14, 16)
    near, far = (("up", "up"), ("level", "half"), ("down", "level"))[i]
    raised(s, far, -4, -0.6, far=True)
    s.poly([(31, 25), (41, 22.6), (44, 22.8), (43.6, 24.4), (32, 27.6)], "b1")
    s.curve([(8, 21.6), (13, 17.4), (22, 16.4), (32, 17.6), (41, 18.6), (37, 23), (28, 27.4), (17, 27.8), (10.4, 25.6)], "s2")
    s.curve([(8, 21.6), (13, 17.4), (22, 16.4), (32, 17.8), (34, 20), (26, 23.8), (17, 25), (10.4, 24.4)], "s3")
    s.curve([(8, 21.4), (13, 17.4), (20, 17), (19, 20.6), (14, 23.2), (10, 23.4)], "s4")
    n = cub([(14, 22.6), (6, 21.6), (2, 15.6), (-6, 14.4)])
    s.tube(n, lambda t: 7.4 - 4.2 * min(1, t * 1.5), "s4")
    s.tube([(x + 0.4, y + 1.2) for x, y in n][5:-2], lambda t: 1.5, "s2")
    raised(s, near)
    head(s, -7, 13.8)
    return s.done()


def jet(s, x, tip, height, width, colour):
    side = 1 if tip > x else -1
    path = bez((x, 31), (x + (tip - x) * 0.2, 30 - height * 1.3), (tip, 30 - height * 0.8))
    s.tube([(a + side * 0.9, b + 0.6) for a, b in path], lambda t: width * (1 - 0.75 * t), "line1")
    s.tube(path, lambda t: width * (1 - 0.8 * t), colour)


def splash(i):
    """Water thrown up around a swan, from the first burst to the last bits of foam."""
    s = Spr(60, 32)
    tall, out = ((0.5, 0), (0.95, 1), (1, 2.4), (0.55, 4.4), (0, 6))[i]
    jets = ((12, 9, 15, 4.6), (14.6, 14, 8, 3.8), (9, 3, 7, 3.4))
    for side in (-1, 1):
        for n, (base, lean, height, width) in enumerate(jets if tall else ()):
            height *= tall * (1 if side > 0 else 0.86)
            x, tip = 30 + side * (base + out), 30 + side * (base + out + lean * tall)
            jet(s, x, tip, height, width * (1 - 0.13 * i), "line2" if n == 1 else "s4")
            if i > 0:
                s.oval(tip + side * (1 + i), 30 - height * (0.8 - 0.1 * i), 1.5 - 0.2 * i, 1.4 - 0.2 * i, "s4")
    wide = 14 + out
    for a in range(20, 161, 4):
        if i > 2 and a % (28 if i == 3 else 20) < 9:
            continue
        x, y = 30 + wide * math.cos(math.radians(a)), 28.4 + 2.6 * math.sin(math.radians(a))
        s.oval(x, y + 0.5, 1.6, 0.9, "line1")
        s.oval(x, y - 0.3, 1.5, 0.8 if i < 3 else 0.5, "s4" if i < 3 else "line2")
    return s.done()


def kick(i):
    """A small spurt where a foot hits the water."""
    s = Spr(24, 32)
    tall = (0.6, 1, 0.5)[i]
    for lean, height, width in ((-7, 7, 3), (6, 9, 3.2), (2, 12, 2.6)):
        jet(s, 12 + lean * 0.2, 12 + lean * (0.7 + 0.3 * i), height * tall, width * (1 - 0.2 * i), "line2" if lean < 0 else "s4")
    s.oval(12, 30.6, 5 + i, 0.8, "line2")
    return s.done()


def droplet(size):
    o = np.full(((1, 2, 2)[size - 1], (1, 1, 2)[size - 1]), I["s4"], np.uint8)
    if size > 1:
        o[-1] = I["line2"]
    return o


def walk():
    s = Spr(42, 40)
    body(s, 29)
    neck(s, (13, 24), (5, 16.5), (16.5, 12), (11.6, 5.4))
    wing(s)
    head(s, 10.6, 5)
    s.poly([(18, 29.6), (19.8, 29.8), (17.4, 36), (18.4, 37.6), (12.6, 37.8), (15.6, 35.8)], "b1")
    s.poly([(24, 29.4), (25.8, 29.2), (28, 34.4), (29.6, 36.6), (24.6, 36.4), (26.4, 34.6)], "b0")
    return s.done()


def legs(angle, step=None):
    """The legs below the waterline row, for a swan facing this way. Steps 0 to 3 are a walk, otherwise it stands."""
    dx, dy = math.cos(math.radians(angle)), math.sin(math.radians(angle))

    def spot(along, across):
        return 21 + along * dx - across * dy, 36 + (along * dy + across * dx) / 2

    s = Spr(42, 40)
    for far in (1, -1):
        along = far * (2 if step is None else (STRIDE, 0, -STRIDE, 0)[step])
        lift = 1.4 if step == (3 if far == 1 else 1) else 0
        (hip, _), (x, y) = spot(along / 3, far * 3), spot(along, far * 3)
        foot = [(a, b - lift) for a, b in (spot(along - 1.4, far * 3), spot(along + 4, far * 3))]
        colour = "b0" if far == 1 and dx < -0.1 else "b1"
        s.tube([(hip, 28), (x, y - lift)], lambda t: 1.7, colour)
        s.tube(foot, lambda t: 1.4 + 2.8 * abs(dy) * t, colour)
    return s.done()[WATERLINE + 1 :]


def recolor(sp, m):
    lut = np.arange(256, dtype=np.uint8)
    for a, b in m.items():
        lut[I[a]] = I[b]
    return lut[sp]


BLACK = {"s4": "b2", "s3": "b1", "s2": "b0", "s1": "b0", "blk": "red", "ok": "red", "oh": "red"}


def black(sp, awake=True):
    """The same swan in black, with a red face, a yellow eye behind it and a white bar near the tip of the beak."""
    o = recolor(sp, BLACK)
    ys, xs = np.nonzero(sp == I["blk"])
    if not len(ys):
        return o
    beak_ys, beak_xs = np.nonzero((sp == I["ok"]) | (sp == I["oh"]))
    face, tip = xs[ys == ys.max()], beak_xs[beak_ys == beak_ys.max()]
    middle, bottom = beak_xs.mean(), beak_ys.max()
    if face[0] < middle < face[-1]:
        o[ys.max(), face[[0, -1]]] = I["ye"]
        o[bottom, tip] = I["s4"]
        return o
    if awake:
        o[ys.max(), face[-1] + 1 if middle < face[0] else face[0] - 1] = I["ye"]
    bar = tip[len(tip) // 2]
    o[bottom, bar] = I["s4"]
    if o[bottom + 1, bar] == 255:
        o[bottom + 1, bar] = I["s4"]
    return o


def paddle(sp, dx, dy):
    """4 frames: rest, head pushed forward by (dx, dy), the same but 1 pixel lower in the water, then head back."""
    pushed = sp.copy()
    pushed[max(dy, 0) : NECK + dy] = np.roll(sp, dx, 1)[max(-dy, 0) : NECK]
    low, low_pushed = np.full_like(sp, 255), np.full_like(sp, 255)
    low[1 : WATERLINE + 1] = sp[:WATERLINE]
    low_pushed[1 : WATERLINE + 1] = pushed[:WATERLINE]
    return [sp, pushed, low_pushed, low]


VIEWS = {
    "back": (back, 0, -1),
    "back-side": (back_side, -1, 0),
    "side": (swim, -1, 0),
    "front-side": (front_side, -1, 1),
    "front": (front, 0, 1),
}


def look(sp, other):
    """The same swan with its head turned, using the head from another view."""
    neck_x, other_x = (round(np.nonzero(a[NECK] != 255)[0].mean()) for a in (sp, other))
    turned = sp.copy()
    turned[:NECK] = np.roll(other, neck_x - other_x, 1)[:NECK]
    return turned


def looks(name):
    ahead, away = {
        "back": (swim(), swim()[:, ::-1]),
        "back-side": (front_side(), back_side()[:, ::-1]),
        "side": (front(), back_side()),
        "front-side": (front_side()[:, ::-1], back_side()),
        "front": (swim(), swim()[:, ::-1]),
    }[name]
    view = VIEWS[name][0]()
    return [look(view, ahead), look(view, away)]


if __name__ == "__main__":
    from pathlib import Path

    out = Path(__file__).parent / "out"
    out.mkdir(exist_ok=True)
    rows = (
        [view() for view, _, _ in VIEWS.values()] + [preen(0), preen(1), sleep(), dip(), dunk(), dunk(1), walk(), black(swim())],
        [turned for name in VIEWS for turned in looks(name)],
    )
    sheet = np.full((44 * len(rows), 43 * max(map(len, rows))), I["w2"], np.uint8)
    for row, poses in enumerate(rows):
        for i, s in enumerate(poses):
            cell = sheet[2 + row * 44 :, 1 + i * 43 :][: s.shape[0], :42]
            cell[s != 255] = s[s != 255]
    img = Image.fromarray(pal(0)[sheet])
    img.resize((img.width * 7, img.height * 7), Image.NEAREST).save(out / "swans.png")
