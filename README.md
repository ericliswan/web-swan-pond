# Swan pond

A pixel-art pond that fades into the page around it. Click it, or press Space or Enter, to add a swan. Each one plays a soft note as it lands. The pond is bright during your day and moody at night.

Live at <https://ericliswan.github.io/web-swan-pond/>.

![Swans dropping into the pond by day, then night falling and fireflies coming out](docs/pond.gif)

## How it works

It's plain JavaScript and WebGL2 on one canvas. The art is drawn by the Python scripts in `art/`, and the sounds are notes made in the browser and two short water recordings.

### Palette numbers

Nothing in the pond is drawn in colour. The water, plants and swans are all drawn as numbers from 0 to 48, and each number stands for one colour in a small palette picture. That picture has two rows, one for day and one for night.

Colour goes on in the last step, which looks up every number and scales the pond up by a whole number so the pixels stay sharp. Nightfall only has to change that lookup. Over a minute it moves from the day row to the night row in 16 steps, and the same step fades the edges into the page.

### Water

The water is a shader that turns layers of noise into five water tones. It updates 10 times a second, while the swans move at your screen's full frame rate.

One slow swell runs through the whole pond, so the open water and the far bank's reflection move together. The reflections are the bank and the swans flipped upside down and swayed sideways by whole pixels. They are squashed by skipping rows, never by blurring. Ripples only appear where something causes them, such as a swan landing or swimming.

### Swans

Each swan is always in one state, and each state has its own speed and length:

| State | What the swan does |
|---|---|
| glide, paddle | swims, slowly or with a wake |
| follow | trails another swan |
| dunk | tips over with its bum in the air |
| waddle | walks on the bank |
| idle, preen | stays put for a bit |
| nap | tucks its head in, more often at night |
| arrive, leave | drops in when you click, or flies off when there are more than 40 |

When a state runs out, the swan picks another by weighted chance from the ones that make sense where it is. Every random choice comes from a seeded generator, so the tests can replay a run exactly.

The swans live in `src/sim/`, which knows nothing about the page or WebGL. The drawing is in `src/render/`.

## Run it

You need Python 3 and a browser with WebGL2.

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>. There is nothing to install or build.

To run the tests, use Node 22.7 or newer:

```
node --test
```

## License

[Apache 2.0](LICENSE), © 2026 ericliswan. You can use, change and share the code and the art, including in paid projects. If you share it or your own version of it, include the license, keep the credit from [`NOTICE`](NOTICE), and mark the files you changed. A credit people can see, like a link in a footer, is welcome too.

The two water recordings in `sounds/` aren't mine. They are free for anyone to use (CC0), from rubberduck's [40 CC0 water / splash / slime SFX](https://opengameart.org/content/40-cc0-water-splash-slime-sfx) and [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx), trimmed and softened.
