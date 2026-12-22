"""Rebuild the approved stills from the files in assets/ and fail if they don't match."""

import draw
from export import *

# The stills have foam on some lily pads by mistake. The layers put it on the rocks instead.
MISPLACED_FOAM = 14
# the dunking swan was redrawn after the stills were approved, so skip the old one
REDRAWN = np.s_[182:226, 290:342]
# the tall grass and the pads after these came later too
APPROVED_PADS = 26
NOISE_LIMIT = 0.01


def load(name):
    return np.array(Image.open(ASSETS / f"{name}.png"))


def place(a, petals):
    sheet = load("sprites")
    info = json.loads((ASSETS / "sprites.json").read_text())
    for p in info["placed"]["wide"]:
        if (p["sprite"] == "petal") == petals and p.get("pad", 0) < APPROVED_PADS:
            r = info["sprites"][p["sprite"]]
            sp = sheet[r["y"] : r["y"] + r["h"], r["x"] : r["x"] + r["w"]]
            over(a, sp[:, ::-1] if p["flip"] else sp, p["x"], p["y"])


def rebuild():
    a = water(WIDE)
    over(a, load("wide/foam"))
    over(a, load("wide/far-bank"))
    place(a, petals=False)
    im = Image.fromarray(a)
    swans(WIDE, im)
    a = np.array(im)
    over(a, load("wide/near-bank"))
    im = Image.fromarray(a)
    put(im, walk(), 408, 240, wl=36, refl=False)
    a = np.array(im)
    over(a, load("wide/front-grass"))
    place(a, petals=True)
    return a


def water_from_export():
    strip = load("noise") / 255
    seeds = CENTRED_NOISE + SCREEN_NOISE
    points = strip[128 * len(seeds) :]

    def exported_table(seed):
        y = seeds.index(seed) * 128
        return np.tile(strip[y : y + 128], (2, 2))

    draw.noise_table = exported_table
    draw.cell_points = lambda seed: np.dstack([points[:, :64], points[:, 64:]])
    return water(WIDE)


if __name__ == "__main__":
    scene = rebuild()
    for colours, name in zip(load("palette"), ("day", "night")):
        still = np.array(Image.open(ASSETS.parent / "docs" / f"target-{name}.png").convert("RGB"))
        rebuilt = colours[scene].repeat(4, 0).repeat(4, 1)
        differs = (rebuilt != still).any(axis=2)[::4, ::4]
        differs[REDRAWN] = False
        differs[tall_grass(WIDE) != 255] = False
        # the swans got darker at night after the stills were approved, the day one still checks their shape
        if name == "night":
            differs[(scene >= I["s0"]) & (scene <= I["oh"])] = False
        wrong = differs.sum()
        print(f"{name}: {wrong} pixels differ from the still, {MISPLACED_FOAM} allowed")
        assert wrong <= MISPLACED_FOAM

    changed = (water(WIDE) != water_from_export()).mean()
    print(f"water: {changed:.2%} of pixels change with the exported noise, {NOISE_LIMIT:.0%} allowed")
    assert changed <= NOISE_LIMIT
