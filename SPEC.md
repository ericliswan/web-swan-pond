# Swan pond spec

An animated pixel-art pond that fades into the page around it. Click it and a swan appears, then wanders around and does its own thing. The pond is bright teal during the visitor's day and dark and moody at night.

The approved look is in `docs/target-day.png` and `docs/target-night.png`. When the site and those pictures disagree, the pictures win, except for the water, the edges of the pond, how bright the swans are at night, and the tall grass and extra lilies along the bottom. All four changed after they were approved. Follow the Rendering section below for the water and edges, the palette in `art/draw.py` for the swans, and `art/scene.py` for the grass and lilies.

## What a visitor sees

1. The pond sits in the middle of a plain page and fades into it at the edges. The page is cream by day and misty grey at night. Two swans are already swimming.
2. A small line of text says "click the pond". It fades after the first click and stays gone on later visits.
3. Clicking water drops a swan in with a splash. Clicking the bank makes one appear on land. Clicking a rock or thick plants does nothing. The sounds are calm and quiet: a soft note and a plop when a swan lands, a bubble when it dips, and three rising notes when it flies away. The notes are made in the browser, and the plop and bubble are short recordings.
4. Swans live on their own from there. At 40 swans, the oldest flies away to make room.
5. About 1 swan in 20 is black.

There are no accounts, no messages and no saved swans. Every visitor gets their own pond, and a refresh starts it over.

## Tech

- Plain JavaScript modules, WebGL2 and one canvas. No engine, no dependencies, no build step.
- The one outside script is GoatCounter, which counts visits without cookies. The pond must work the same if it is blocked.
- Python is only used offline, to draw the art into image files.
- Hosted on GitHub Pages.
- Pond logic (`src/sim/`) never touches the DOM or WebGL, so it can be tested with `node --test`.

```
index.html
src/
  main.js          start-up and the frame loop
  page.js          the page colour, and the time of day the site is showing
  clock.js         day or night, and the blend between them
  sound.js         soft notes, the plop and the bubble
  render/          WebGL: index buffer, water, sprites, palette pass
  sim/             pond state: swans, zones, lilies, ripples
assets/            images exported from art/
sounds/            the two water recordings
art/               Python that draws the art
tests/
docs/              the approved stills
```

## Rendering

Everything is drawn as **palette numbers**, and colour is only added at the very end. This is what makes day and night cheap.

1. **Water pass.** A shader fills a small buffer (`R8`), the size of the pond, with palette numbers.
2. **Sprite pass.** Banks, lilies, reflections, swans and grass are drawn into the same buffer. Index 255 is transparent, so discard it. Blending stays off.
3. **Palette pass.** Look up each number in the palette texture and scale up to the screen with nearest-neighbour. The edges of the pond fade into the page colour here too, which is the last one in the palette.

Rules:

- Scale by whole numbers only, measured in device pixels. Use the largest scale that fits the pond in the window and keeps it under 85% of the height. There are two ponds, wide (480x270) and tall (240x400). Show whichever one covers more of the window, so phones held upright get the tall one and the swans don't get tiny.
- Round positions to whole pixels when drawing. Keep decimals in the simulation.
- Never scale or rotate a sprite. Mirroring is fine.
- Load index images with colour-space conversion and premultiplied alpha turned off, or the numbers will be corrupted.

Draw order: water, reflections, ripples, far bank, then lilies and swans sorted by their y position, then near bank, then front grass, then fireflies at night.

### Water

The soft patches of colour come from `water()` in `art/draw.py`, ported to the shader with its random tables exported to a texture. The movement and the bank's reflection are drawn only in the shader, so they don't match the stills.

- Water updates 10 times a second. Swans move at full frame rate.
- The whole pond drifts together, as one slow swell. There are no light lines on open water.
- The far bank is reflected upside down along the shoreline, squashed to about 70% height by skipping rows and drawn in dark water colours, with a ragged lower edge.
- That reflection wobbles sideways by whole pixels, one row at a time, and more the further it is from the shore.
- Open water gets a little darker towards the far bank.

### Reflections and ripples

- A swan's reflection is its own sprite, flipped, squashed to about 60% height, shifted sideways in rows and drawn in water colours. Squashing here means skipping rows, so the pixel grid holds.
- Ripples are flat rings, about 0.36 as tall as they are wide, drawn as broken dashes. They grow while their dashes shrink away, since there is no transparency.
- A ripple only appears where something makes it, like a swan swimming or landing. Never at random.

## Day and night

- Day is 6:00 to 18:00 on the visitor's own clock. Both times are constants in `src/clock.js`.
- No location permission, no network request.
- The change takes 60 seconds at each end if the page is open. Blend the two palettes in 16 steps so it still feels like pixel art.
- Read the clock every frame, so it's always right when the tab comes back.
- `?time=day` and `?time=night` force a palette, for testing and for sharing screenshots.

## Zones

Each pond has a hidden map the same size as it, `assets/wide/zones.png` and `assets/tall/zones.png`:

| Value | Meaning | Swans can |
|---|---|---|
| 0 | Water | swim, land, dunk |
| 1 | Bank | walk, spawn |
| 2 | Blocked (rock, thick plants) | nothing |

Swans may cross between water and bank only where the two touch. Lilies are soft: swans push them, and they drift back to where they started.

## Swans

Each swan has a position, a heading (8 directions, drawn as 5 and mirrored), a state, a time left in that state, and a random seed for personality.

| State | Where | Lasts | Notes |
|---|---|---|---|
| glide | water | 3 to 8 s | slow drift, 6 px/s |
| paddle | water | 2 to 6 s | 16 px/s, leaves a wake |
| waddle | bank | 2 to 5 s | 8 px/s, body rocks by 1 px |
| idle | both | 1 to 4 s | looks around |
| preen | both | 2 to 5 s | |
| dunk | water | 2 to 3 s | bum up, droplets, ripples when it comes back up |
| nap | both | 10 to 30 s | head tucked; more likely at night |
| follow | water | 5 to 15 s | trails another swan about 45 px behind |
| arrive | both | 0.6 s | splash on water, small hop on land |
| leave | both | until off screen | takes off and flies away |

- When a state runs out, pick the next one by weighted chance.
- Swans steer around rocks, the faded edges of the pond and each other. They turn one direction step at a time and never snap around.
- Up-and-down movement is half speed, because the pond is seen at an angle.
- All randomness comes from a seeded generator passed in, so tests can repeat a run exactly.

## Phones, speed and access

- 60 frames a second with 40 swans on a mid-range phone.
- Pause when the tab is hidden, and don't fast-forward on return.
- Portrait phones get their own tall scene (240x400), since a cropped wide scene only shows one or two swans.
- With reduced motion turned on, water updates twice a second and the plants stay still.
- Space or Enter adds a swan in a random open spot. The canvas has a text description.
- If WebGL2 is missing, show the still picture for the time of day.

## Not in version 1

Saved ponds, shared ponds, naming swans, feeding, seasons, weather, cygnets.
