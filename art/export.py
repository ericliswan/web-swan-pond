"""Write the files the site loads into assets/."""

from pathlib import Path

from scene import *

ASSETS = Path(__file__).parent.parent / "assets"


def save(name, a):
    Image.fromarray(a).save(ASSETS / f"{name}.png", optimize=True)


if __name__ == "__main__":
    ASSETS.mkdir(exist_ok=True)
    rnd = random.Random(4)
    for name, a in layers(rnd).items():
        save(name, a)
    save("palette", np.stack([pal(0), pal(1)]))
