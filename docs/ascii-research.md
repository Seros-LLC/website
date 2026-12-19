# ASCII research notes

Date: 2026-12-18. Local research for the Seros animated ASCII library.
Nothing here is copied into the site; it records what other people do, what we use, and what we leave out.

## Sources reviewed

- **TerminalTextEffects (TTE)** — Python effect engine, MIT. Per-character actors on Bezier paths, scenes, symbol/colour envelopes, 37 built-in effects (`decrypt`, `scatter`, `rings`, `beams`, `spotlights`, `waves`, `swarm`, `thunderstorm`, ...), typed effect options auto-exposed as CLI flags, frame iterator usable as a library, inline output that restores the terminal. https://github.com/ChrisBuilds/terminaltexteffects and https://pypi.org/project/terminaltexteffects/
- **StaticFX** — pure-Python, zero-dependency terminal effect player (50 hand-written effects plus seeded procedural ones). Example one-frame CLI: `staticfx render galaxy --size 80x24`. Themes, looks, seeded repeatability. https://pypi.org/project/staticfx
- **asciimatics** — Python curses-like Screen/Scene/Effect model, particle emitters, sprites, image-to-ASCII. https://github.com/peterbrittain/asciimatics
- **ascii-animator** — small Python library with an `Animation` class (`grid` plus `cycle()`) for custom looped terminal animations, plus GIF playback. https://github.com/soda480/ascii-animator
- **asciivideo** — deterministic scene timeline (text, sprites, banners, particles, borders, loading bars) rendered to MP4 or self-contained HTML. Design rules: one subject per scene, restrained motion, scatter-assemble and scramble-decode, seeded output. https://github.com/GordenSun/asciivideo/blob/main/SKILL.md
- **asciifx / ascii-animations research** — deep survey of engines and rendering rules: effects as post-process shaders over a cell buffer, easing and springs, spatial patterns, ordered dithering, sub-cell glyph tiers (half-block, braille, quadrants, sextants, octants), 10-15 fps without terminal sync, pure functions of `(tick, seed, size)`, golden-frame tests. https://github.com/cyperx84/ascii-animations/blob/main/docs/research.md
- **ASCII art craft**: density ramps and vertical compression (a character cell is about twice as tall as wide, so sample half as many rows; reverse the ramp for light backgrounds). https://kitparlor.com/guides/how-ascii-art-works and https://scipython.com/blog/ascii-art
- **Shape-based ASCII rendering**: pick glyphs by the shape they occupy in a cell (upper/lower or 6D sampling vectors) instead of brightness alone, with contrast enhancement. https://alexharri.com/blog/ascii-rendering
- **3D ASCII rendering**: the classic spinning donut (surface point sampling, z-buffer, Lambert shading, projection) and its explanation. https://www.a1k0n.net/2011/07/20/donut-math.html and https://kciter.so/posts/ascii-3d-renderer/en

## What other Python work does well

1. **One clear motion per piece.** TTE and asciivideo both favour a single readable idea (decrypt, sweep, rings, assemble) over a pile of simultaneous effects.
2. **Deterministic, seeded frames.** StaticFX's generated effects and asciivideo's renderer are repeatable. Randomness comes from a seed, not a clock or global RNG.
3. **Text-first effects for intros.** `decrypt`, `scatter`, `highlight` and `type` are the most reused banners in terminals. They suit CLI splashes and terminal banners.
4. **Cheap, flicker-free terminal output.** Do not clear the whole screen every frame. Move the cursor home, clear each line, and write one frame per tick. Restore the cursor and colours on exit or interrupt. Respect `NO_COLOR` and do not animate in pipes.
5. **ASCII is a rendering budget.** Braille gives 2x4 dots per cell, half-blocks give two colours per cell, sextants/octants give more resolution but depend on the terminal font. Plain ASCII renders everywhere.

## What we adopted

- **Pure frame functions of time** in both `assets/ascii-anim.js` and `tools/ascii_art.py`, so the same time gives the same frame in the browser, tests and terminal. A parity test checks all pieces at several times.
- **Plain ASCII glyphs only.** No braille or block glyphs: the site font is JetBrains Mono, older terminals and fallback fonts may lack them, and the Seros direction is an inscription in ASCII. Dense glyphs read as more light/ink on the parchment palette, matching the existing hero ramp.
- **Cell-aspect correction** (vertical factor about 2.05) wherever a shape is circular or angular: eclipse discs and corona, the Pharos beam, the fountain arcs.
- **One idea per piece, seeded particles, no storage or network.**
  - `galley` — sine-wave water, synchronized oar sweep, small sprite art and a flying pennant.
  - `fountain` — ballistic particle arcs (gravity, seeded launch angles) over a wave basin.
  - `eclipse` — two discs, occlusion, a radial corona field and stars that come out at totality.
  - `pharos` — a rotating lighthouse beam (angular falloff) over a night sea.
  - `aquila` — parametric feather lines that flap with phase lag.
  - `inscription` — scramble-decode of a 5x7 bitmap word, a glint pass, then dissolve and restart. This is the terminal-banner style from TTE/asciivideo.
- **Terminal hygiene in `tools/ascii_art.py`:** fixed-size in-place redraw (`ESC[H` plus `ESC[K` per line) instead of a full clear each frame, hidden cursor restored on exit, `--no-color` and `NO_COLOR`, plain one-frame output when stdout is not a terminal.

## Deliberately not adopted (yet)

- Truecolor gradients, half-block/braille/sextant rendering: better for photo/video conversion, but they need font and terminal support and would break JS/Python glyph parity with the website style.
- Image/GIF conversion pipelines (asciimatics, ascii-animator): Seros art stays original and procedural; no image assets or extra dependencies.
- A 3D z-buffer renderer (donut.c style): a good next step for a rotating orb or obelisk, but it adds point-sampling and float-rounding complexity to the JS/Python parity.
- Terminal detection probes, alternate screen, recording formats and effect DSLs: useful for a full player, too heavy for a small reusable library.
