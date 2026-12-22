# Summit Goat

A one-button climbing game. A white mountain goat hops up floating blocks in the sky to reach the summit. 100 levels, each one longer and harder than the last. Works on phones, tablets and desktop browsers.

## Run it

Open `index.html` in any modern browser. No build step and no install. The display fonts load from Google Fonts when you are online and fall back to system fonts when you are not.

## Controls

- Phone or tablet: tap anywhere
- Desktop: click, or press Space, Up arrow or W
- Pause: the pause button, Esc or P. Sound: the speaker button or M.

## Rules

- Each tap jumps to the next block up. The goat always lands on the gold ring, so the skill is in the timing.
- Score: each jump 2 points, each new block 5 points, and 1000 points for reaching the top of level 100.
- Level n has n x 100 blocks. Level 1 has 100 blocks, level 100 has 10,000.
- Leopard: land on it and the game is over.
- Scorpion: you are poisoned and fall 2 blocks. You get one more jump, then the game is over.
- Eagle: a red warning shows where it will fly. If it hits you, you fall 2 blocks. Jump to dodge it.
- Cracked blocks crumble if you wait too long and drop you 1 block (from level 10).
- A flag block every 100 blocks saves your place for the current run.
- Game over shows score, level (x / 100) and a Restart button.

## How levels get harder

More animals per block, faster animals, bigger animals, narrower blocks, drifting blocks (from level 8), cracked blocks (level 10), two animals on one block (level 20), more frequent and faster eagles (from level 3), and a fainter landing ring.

## Files

- `index.html` the page and menus
- `style.css` interface styles
- `js/config.js` rules, tuning numbers and the level generator
- `js/audio.js` synthesized sound effects (no audio files)
- `js/render.js`, `js/world.js` drawing
- `js/game.js` goat movement, hazards and scoring
- `js/ui.js` menus, input and saved progress
- `assets/` all artwork as SVG
- `tools/make_art.py` the script that draws the artwork

## Tuning

Open `js/config.js`. The top block holds the numbers you are most likely to change, such as `BLOCKS_STEP`, `POINTS_JUMP`, `POINTS_BLOCK`, `KNOCK_BLOCKS` and `POISON_JUMPS`. The per-level difficulty curve is in `SG.levelInfo`.

## Credits

All artwork was drawn for this game from scratch by `tools/make_art.py`. All sounds are generated in the browser. No third-party images, sounds or code are included.
