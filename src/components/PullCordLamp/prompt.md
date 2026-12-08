# Prompt: Pull Cord Lamp component (for your own component library)

Paste this into Claude (or any coding agent) to rebuild this component from scratch.

---

Build a reusable **PullCordLamp** component (React + TypeScript, one plain CSS file, no extra dependencies), plus a demo page.

**What it does:** a dark/light (on/off) switch drawn as a hanging ceiling lamp with a pull cord. The user drags the cord's bead down; the cord stretches with resistance, and letting go past a threshold (or after a quick tug) clicks the lamp on or off. The cord springs back with a small overshoot and swings. When on, the bulb lights and a soft cone of light falls below the shade. Clicking the bead, or Space/Enter, also toggles it (with a short automatic tug).

**Props:** `on` (controlled), `defaultOn = false` (uncontrolled), `onChange(on)`, `label = "Light"` (accessible name), `size = 120` (shade width in px; everything scales with it), `lightColor = "#ffcf7a"`, `className`, `style`.

**Scaling:** set the root's `font-size` to `size / 10` px, so `1em` = a tenth of the shade width, and size every part in `em`.

**Drawing (all decorative, `aria-hidden="true"`):**
- Root: `position: relative; display: inline-block; width: 10em; height: 13.25em`.
- An inline SVG lamp, `viewBox="0 0 120 100"`, `10em × 8.333em`, at the top:
  - wire: line (60,0)→(60,34), stroke `#3d434c`, width 2;
  - cap: rect x52 y30 16×12, rx 2.5, fill `#3d434c`;
  - shade: path `M14 92C14 62 34 40 60 40S106 62 106 92Z`, fill `#2c3138`;
  - shine: path `M24 84C25 66 36 52 52 47`, white stroke at 14% opacity, width 2.5, round caps;
  - lip: ellipse cx60 cy92 rx46 ry4.5, fill `#0d0f12` (off) / `color-mix(lightColor 75%, #fff)` (on);
  - bulb: circle cx60 cy93 r8.5, fill `#d8d2c4` (off) / `color-mix(lightColor 40%, #fff)` (on).
- Halo (behind the SVG): circle 9em across, centred on (5em, 7.75em), `radial-gradient(closest-side, lightColor at 70%, transparent)`.
- Cone (behind the SVG): 28em × 24em, top at 7.6em, centred on 5em, `clip-path: polygon(36.3% 0, 63.7% 0, 100% 100%, 0 100%)`, background `radial-gradient(ellipse 55% 100% at 50% 0, lightColor 45%, lightColor 12% at 55%, transparent)`. `pointer-events: none`; it may spill over whatever sits below.
- Expose colours as custom properties: `--pcl-shade #2c3138`, `--pcl-metal #3d434c`, `--pcl-cord #9aa0a8`, `--pcl-bead #c8a36b`, `--pcl-focus #4c8dff`, `--pcl-light` (from the prop).
- Light timing is asymmetric, like a real bulb: turning on fades lip, bulb, halo and cone in 120ms; turning off fades them out over 450ms; both `cubic-bezier(0.23, 1, 0.32, 1)`. Drive it from `data-on="true|false"` on the root.

**Cord:**
- A zero-size wrapper at `left: 6.167em; top: 7.75em` (just under the lip, right of the bulb), `transform-origin: 0 0`; JS rotates it to swing.
- The string: `0.15em` wide (min 1px), `4.5em` long, `#9aa0a8`, `transform-origin: top`; JS stretches it with `scaleY((length + pull) / length)` (never below 0.5).
- The bead is the real control: a `<button type="button" role="switch" aria-checked aria-label={label}>` placed at the string's end with `translate(-50%, -50%)`, then `translateY(pull)`. The button is the hit area, `max(44px, 2.6em)` square, transparent, `touch-action: none`, `cursor: grab`. Its `::before` is the visible bead: `max(8px, 1.3em)` circle, radial gradient (light highlight at 35% 30%, `--pcl-bead`, darker edge), shadow `0 0.15em 0.3em rgb(0 0 0 / 0.3)`; `scale(0.9)` on `:active` (120ms). Focus ring on `:focus-visible` as `0 0 0 2px Canvas, 0 0 0 4px var(--pcl-focus)` on the bead.
- While dragged past the threshold, set `data-armed="true"` on the root and give the bead a 0.3em ring of `lightColor` at 55%, so the user knows letting go will click.

**Gesture (Pointer Events + `setPointerCapture`; one rAF loop):**
- Pointer down (primary button only, ignore extra pointers): capture, and grab from the bead's current position even mid-bounce.
- Ignore movement under 4px (so a plain press stays a click).
- Pull = start + vertical movement. 1:1 for the first 60px, then rubber-band: `60 + (d·120·0.55) / (120 + 0.55·d)` for the overshoot `d`. Pushing up moves it only 15% of the same curve.
- Sideways movement tilts the cord: angle = `atan2(dx, length + pull)`, clamped to ±35°.
- Keep the last ~80ms of samples to measure the release speed.
- Release: toggle if pull ≥ 40px, or if the downward speed is > 0.45 px/ms and pull > 10px. Hand the release speed (clamped to ±3000 px/s) to the spring as its starting velocity, and kick the swing by 110°/s, alternating direction each time.
- Pointer cancel: spring back without toggling.
- Swallow the `click` that follows a drag; keyboard clicks (`event.detail === 0`) always count.
- Click / Space / Enter: toggle at once and add +900 px/s of downward velocity, which reads as a quick ~30px auto-tug.

**Springs (semi-implicit Euler, fixed 1/240s substeps, frame dt capped at 1/30s):**
- Pull: stiffness 520, damping `2·0.5·√520` (ratio 0.5: a small overshoot above rest).
- Swing: stiffness 60, damping `2·0.12·√60` (a loose pendulum, about 0.8s per swing).
- Stop the loop when |pull| < 0.1px, |v| < 1px/s, |angle| < 0.05°, |angular v| < 0.5°/s; snap to rest.
- Write transforms straight to the elements; never re-render React per frame. Cancel the rAF on unmount.

**Reduced motion (`prefers-reduced-motion: reduce`):** the cord never moves, stretches or swings, and clicks have no auto-tug. Dragging past the threshold (measured from the pointer) and clicking still toggle. The light fades stay (opacity only).

**Other:** React owns `className`, so all DOM-driven state uses `data-*`. Prefix every class `pcl-`. In forced-colors mode paint the bead `ButtonText`.

**Demo:** (1) a reading card that switches its own background `#f6f1e7` ↔ `#15181c` and text colour (400ms) as the lamp turns on/off, lamp at `size={110}`, controlled; (2) a 56px site header with a `size={40}` lamp at the right that switches the header light/dark; (3) a dark panel with three `size={84}` lamps in warm `#ffcf7a`, daylight `#bfe6ff` and neon pink `#ff8fd0`, uncontrolled.
