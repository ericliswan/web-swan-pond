# Roadmap

Each box is one commit. The text after the box is a suggested commit message. Tick the box in the same commit that does the work.

If a box turns out to be two jobs, split it. If a bug turns up later, its fix gets its own commit.

## 1. Set up

- [x] Add spec, roadmap and approved stills
- [x] Add README with a screenshot and how to run it
- [x] Add index.html with a full-window canvas
- [x] Add a first test and run tests on every push
- [x] Deploy to GitHub Pages from main

**Done when:** a blank page is live at a public link.

## 2. Art files

- [x] Split the scene script into separate layers: far bank, near bank, front grass
- [x] Export layers as palette-number images
- [x] Export the day and night palettes as one small image
- [x] Export lily pads, lotuses and petals as sprites
- [x] Export the zone map for water, bank and rock
- [x] Export the water noise tables
- [x] Check that the exported layers rebuild the approved still

**Done when:** one command regenerates everything in `assets/`.

## 3. Pixels on screen

- [x] Set up WebGL2 with a 480x270 index buffer
- [x] Add the palette pass
- [x] Scale by whole numbers and crop to cover the window
- [x] Draw the far bank, near bank and grass layers
- [x] Handle window resizing and high-density screens
- [x] Fade the pond into the page instead of filling the screen

**Done when:** the banks look sharp at any window size, over flat teal water.

## 4. Water

- [x] Port the water base tones to a shader
- [x] Add the light lines
- [x] Animate the light lines at 10 updates a second
- [x] Soften the light lines so they stop looking like branches
- [x] Add wobbling tree reflections
- [x] Add the foam line along the shore
- [x] Drift the water as one and drop the light lines

**Done when:** you could happily watch the empty pond for a minute.

## 5. Day and night

- [x] Pick day or night from the visitor's clock
- [x] Test the clock around 6:00, 18:00 and midnight
- [x] Blend between palettes in 16 steps
- [x] Add ?time=day and ?time=night
- [x] Tune the night palette on the live site

**Done when:** changing your computer's clock changes the pond.

## 6. One swan

- [x] Draw the sprite pass with transparency and mirroring
- [x] Export the side-view swan and show it on the water
- [x] Draw the front, back and two diagonal views
- [x] Add paddle frames
- [x] Move a swan across the pond with smooth turning
- [x] Add its reflection
- [x] Add ripples and a wake

**Done when:** a single swan crossing the pond looks good enough to post.

## 7. Swan behaviour

- [x] Add the seeded random generator
- [x] Add the state machine with glide, paddle and idle
- [ ] Keep swans inside their zones, with tests
- [ ] Steer around rocks and other swans
- [ ] Add preening
- [ ] Redraw the dunking swan with a rounder, fluffier bum
- [ ] Add dunking with droplets
- [ ] Add napping, more often at night
- [ ] Add walking on the bank, and getting in and out of the water
- [ ] Add following

**Done when:** five swans left alone for ten minutes never get stuck or overlap badly.

## 8. Clicking

- [ ] Turn a click into a pond position, with tests for cropping
- [ ] Spawn a swan with a splash on water
- [ ] Spawn a swan with a hop on the bank
- [ ] Sort swans and lilies by depth
- [ ] Add the flying-away animation and the 40-swan limit
- [ ] Add the rare black swan
- [ ] Start with two swans and a "click the pond" hint
- [ ] Add Space and Enter for keyboard users

**Done when:** a friend can use it without being told anything.

## 9. A livelier pond

- [ ] Make lilies bob and get nudged by swans
- [ ] Drift petals across the water
- [ ] Sway the grass, ferns and cattails
- [ ] Fill out the bottom of the scene with taller grass and more lilies
- [ ] Add fireflies at night

**Done when:** something small is always moving somewhere.

## 10. Phones and speed

- [ ] Add a portrait scene for phones
- [ ] Pause when the tab is hidden
- [ ] Respect reduced motion
- [ ] Fall back to a still picture without WebGL2
- [ ] Hit 60 frames a second with 40 swans on a phone

**Done when:** it runs smoothly on your phone and a friend's older one.

## 11. Ship it

- [ ] Add a page title, icon and link preview image
- [ ] Record a short loop for the README
- [ ] Write how it works: palette numbers, water and swan states
- [ ] Add a license
- [ ] Tag v1.0.0

## Ideas for later

Cygnets, honking when you click a swan, sound, rain, cherry blossom season, bread.
