"""Write the files the site loads into assets/."""

import json
from pathlib import Path

from PIL import ImageFilter

from scene import *

ASSETS = Path(__file__).parent.parent / "assets"
CENTRED_NOISE = (3, 4, 5, 31, 32, 33, 34, 41, 42)
SCREEN_NOISE = (9, 21, 22, 23)
CELL_SEED = 7
# the widest picture every phone can load
SHEET_WIDTH = 2048


def save(name, a):
    Image.fromarray(a).save(ASSETS / f"{name}.png", optimize=True)


def pad_sprite(s, p):
    im = Image.new("L", (s.w, s.h), 255)
    pad(ImageDraw.Draw(im), *p)
    a = np.array(im)
    ys, xs = np.nonzero(a != 255)
    x, y = int(xs.min()), int(ys.min())
    return a[y : ys.max() + 1, x : xs.max() + 1], x, y


def lotus_sprite():
    im = Image.new("L", (len(LOTUS[0]), len(LOTUS)), 255)
    stamp(im, LOTUS, LOTUS_KEY, 0, 0)
    return np.array(im)


def sprites(scenes):
    drawn = {"lotus": lotus_sprite(), "petal": PETAL, "swan-dip": dip(), "swan-sleep": sleep()}
    for turn, (name, (view, dx, dy)) in enumerate(VIEWS.items()):
        for step in (0, 1, 2, 3, None):
            drawn[f"legs-{name}-{'stand' if step is None else step}"] = legs(270 - 45 * turn, step)
        for i, frame in enumerate(paddle(view(), dx, dy)):
            drawn[f"swan-{name}-{i}"] = frame
        for i, turned in enumerate(looks(name)):
            drawn[f"swan-{name}-look-{i}"] = turned
    for i in range(2):
        drawn[f"swan-preen-{i}"] = preen(i)
        drawn[f"swan-dunk-{i}"] = dunk(i)
        drawn[f"swan-land-{i}"] = land(i)
    for i in range(3):
        drawn[f"swan-fly-{i}"] = fly(i)
    for name in [name for name in drawn if name.startswith("swan-")]:
        drawn[name.replace("swan", "black")] = black(drawn[name], awake=name != "swan-sleep")
    for i in range(3):
        drawn[f"droplet-{i + 1}"] = droplet(i + 1)
        drawn[f"kick-{i}"] = kick(i)
        drawn[f"firefly-{i}"] = np.array([[FIREFLY_KEY[c] for c in row] for row in FIREFLY[i]], np.uint8)
    for i in range(5):
        drawn[f"splash-{i}"] = splash(i)
    placed = {}
    for shape, (s, swaying, petal_spots) in scenes.items():
        spots = placed[shape] = []
        for i, frames in enumerate(swaying):
            ys, xs = np.nonzero((np.array(frames) != 255).any(axis=0))
            x, y = int(xs.min()), int(ys.min())
            for k, a in enumerate(frames):
                drawn[f"{shape}-plant-{i}-{k}"] = a[y : ys.max() + 1, x : xs.max() + 1]
            plant = f"{shape}-plant-{i}"
            spots.append({"sprite": f"{plant}-{LEANS.index(0)}", "x": x, "y": y, "flip": False, "plant": plant})
        for i, p in enumerate(s.pads):
            drawn[f"{shape}-pad-{i}"], x, y = pad_sprite(s, p)
            spots.append({"sprite": f"{shape}-pad-{i}", "x": x, "y": y, "flip": False, "pad": i})
        spots += [{"sprite": "lotus", "x": x, "y": y, "flip": bool(f), "pad": pad} for x, y, f, pad in s.lotuses]
        spots += [{"sprite": "petal", "x": x, "y": y, "flip": False} for x, y in petal_spots]

    tallest = max(len(a) for a in drawn.values())
    rects = {}
    x = y = 0
    for name, a in drawn.items():
        h, w = a.shape
        if x + w > SHEET_WIDTH:
            x, y = 0, y + tallest
        rects[name] = {"x": x, "y": y, "w": w, "h": h}
        x += w
    sheet = np.full((y + tallest, SHEET_WIDTH), 255, np.uint8)
    for name, r in rects.items():
        over(sheet, drawn[name], r["x"], r["y"])
    save("sprites", sheet)
    (ASSETS / "sprites.json").write_text(json.dumps({"sprites": rects, "placed": placed}))


def zones(far, near):
    water, bank, blocked = 0, 1, 2
    land = near != 255
    moss = (near >= I["m0"]) & (near <= I["m3"])

    def blur(mask):
        return np.array(Image.fromarray(np.uint8(mask) * 255).filter(ImageFilter.BoxBlur(3)))

    z = np.full(near.shape, water, np.uint8)
    z[land | (far != 255)] = blocked
    z[land & (blur(moss) > blur(land & ~moss))] = bank
    return z


# same fade as src/render/palette-pass.js, so change them together
def faded(scene, colours):
    h, w = scene.shape
    y, x = np.mgrid[:h, :w]
    corner, mist = 80, 52
    past_x = abs(x + 0.5 - w / 2) - (w / 2 - corner)
    past_y = abs(y + 0.5 - h / 2) - (h / 2 - corner)
    inside = corner - np.hypot(np.maximum(past_x, 0), np.maximum(past_y, 0)) - np.minimum(np.maximum(past_x, past_y), 0)
    t = np.clip(inside / mist, 0, 1)
    pond = (t * t * (3 - 2 * t))[..., None]
    return np.round(colours[-1] * (1 - pond) + colours[scene] * pond).astype(np.uint8)


def enlarged(a, times):
    return a.repeat(times, 0).repeat(times, 1)


def icon():
    view, dx, dy = VIEWS["side"]
    a = np.full((45, 45), I["w2"], np.uint8)
    over(a, paddle(view(), dx, dy)[0], 1, 5)
    return enlarged(pal(0)[a], 4)


def tab_icon():
    past = np.maximum(abs(np.arange(45) - 22) - 11.5, 0)
    inside = np.hypot(past, past[:, None]) <= 11
    return np.dstack([icon(), enlarged(inside * np.uint8(255), 4)])


def noise_tile(seed, start):
    i = np.arange(start, start + 128)
    tile = np.empty((128, 128))
    tile[np.ix_(i % 128, i % 128)] = noise_table(seed)[np.ix_(i % 256, i % 256)]
    return tile


def noise():
    tiles = [noise_tile(s, -64) for s in CENTRED_NOISE] + [noise_tile(s, 0) for s in SCREEN_NOISE]
    points = cell_points(CELL_SEED)
    strip = np.vstack(tiles + [np.hstack([points[..., 0], points[..., 1]])])
    return np.round(strip * 255).astype(np.uint8)


if __name__ == "__main__":
    scenes = {}
    for shape, s in (("wide", WIDE), ("tall", TALL)):
        (ASSETS / shape).mkdir(parents=True, exist_ok=True)
        still_scene, parts, swaying, petal_spots = build(s, lines=False)
        for k, name in enumerate(("day", "night")):
            save(f"{shape}/still-{name}", faded(still_scene, pal(k)))
        if shape == "wide":
            save("preview", enlarged(pal(0)[still_scene[40:250, 60:460]], 3))
        for name, a in parts.items():
            save(f"{shape}/{name}", a)
        for frames in swaying:
            over(parts["far-bank"], still(frames))
        save(f"{shape}/zones", zones(parts["far-bank"], parts["near-bank"]))
        scenes[shape] = s, swaying, petal_spots
    save("palette", np.stack([pal(0), pal(1)]))
    (ASSETS / "page.css").write_text(f":root {{ --day-page: {P[-1][1]}; --night-page: {P[-1][2]}; }}\n")
    sprites(scenes)
    # iphones round this one themselves, see-through corners would go black
    save("icon", icon())
    save("tab-icon", tab_icon())
    save("noise", noise())
