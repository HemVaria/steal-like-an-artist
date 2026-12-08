# Prompt: Developing Photo component (for your own component library)

Paste this into Claude (or any coding agent) to rebuild this component from scratch.

---

Build a reusable **DevelopingPhoto** component (React + TypeScript, one plain CSS file, GSAP + ScrollTrigger), plus a demo page.

**What it does:** an instant photo print (white frame, square picture, thick bottom border with a handwritten caption) whose picture *develops*: it starts as a murky grey-brown/teal blank, then goes washed-out, low-contrast and warm, then becomes the full-colour photo. By default the developing is scrubbed by scroll. The user can grab the photo and shake it: it follows the pointer, swings on a spring, develops faster while shaken, and settles back to its resting tilt when let go.

**Props:**
- `src: string`, `alt: string` (required; always a real `<img>` with that alt, in every state)
- `caption?: string` (real text in a `<figcaption>`)
- `tilt?: number` resting rotation in degrees, default `-2`
- `trigger?: "scroll" | "shake" | "load"`, default `"scroll"`
- `duration?: number` seconds for `"load"`, default `4`
- `objectPosition?: string` (CSS object-position on the img, to crop the square onto another part of the picture)
- `className`, `style` pass-through. Width comes from the CSS variable `--dph-w` (default `300px`).

**Markup:** `div.dph` (root, scroll trigger, width `min(var(--dph-w), 100%)`, `container-type: inline-size`) > `div.dph-card` (the JS-moved layer) > `figure.dph-frame` > `div.dph-window` (`img.dph-img`, `span.dph-murk` and `span.dph-sheen`, both `aria-hidden`) + `figcaption.dph-caption`. Prefix every class `dph-`. State set from JS goes in `data-*` attributes on the root (`data-live`, `data-held`, `data-state="blank|developing|developed"`), never in `className`.

**Look:**
- Frame: `padding: 6% 6% 0`, radius 3px, paper `#f7f5ef` with `radial-gradient(120% 80% at 20% 0%, #fff 0%, transparent 60%)` and `linear-gradient(180deg, transparent 70%, #ece8de 100%)` on top. Shadow `0 1px 1px rgba(30,24,16,.08), 0 2px 4px rgba(30,24,16,.08), 0 14px 28px -12px rgba(30,24,16,.35)`.
- Window: `aspect-ratio: 1`, overflow hidden, background `#3b4441`; img `object-fit: cover`, `pointer-events: none`, `draggable={false}`.
- Murk (the blank): `radial-gradient(90% 70% at 30% 25%, rgba(110,100,82,.55), transparent 70%), linear-gradient(160deg, #4b463c 0%, #3c4744 55%, #2c3838 100%)`; its opacity is 0 by default (so no-JS and reduced motion show the finished photo).
- Sheen: `inset 0 0 0 1px rgba(0,0,0,.14), inset 0 1px 3px rgba(0,0,0,.35)` plus `linear-gradient(125deg, rgba(255,255,255,.14) 0%, transparent 38%)`.
- Caption: `min-height: 24cqi`, centred, colour `#2b2a33`, font `"Bradley Hand", "Segoe Print", "Chalkboard SE", cursive`, size `max(12px, 6.8cqi)`, line-height 1.15, rotated `-1.2deg`. No caption: frame gets `padding-bottom: 24%` so the thick border stays.
- Card: `transform: rotate(var(--dph-tilt))` (the tilt prop), `transform-origin: 50% 45%`.
- Held (`[data-held]`): root `z-index: 2`, frame `scale(1.03)` and a deeper shadow `0 1px 1px rgba(30,24,16,.08), 0 6px 10px rgba(30,24,16,.1), 0 30px 48px -16px rgba(30,24,16,.42)`, both over 220ms `cubic-bezier(0.23, 1, 0.32, 1)`. Cursor grab / grabbing; when live: `touch-action: none`, no text selection, no touch callout.

**Developing (progress p from 0 to 1):**
- `murk.opacity = (1 - clamp(p / 0.55)) ^ 1.5`
- `img.filter = saturate(0.15 + 0.85p) contrast(0.45 + 0.55p) sepia(0.9 · (1 − p)^0.7) brightness(1.12 − 0.12p)`. Order matters: sepia after saturate, so the middle stage reads warm, not grey.
- p = clamp(base + shakeBonus). `base` comes from the trigger:
  - `"scroll"`: `gsap.to(base, { v: 1, ease: "none", scrollTrigger: { trigger: root, start: "top 85%", end: "top 25%", scrub: 0.6, refreshPriority: -2 } })` (runs backwards on scroll up).
  - `"load"`: `gsap.to(base, { v: 1, duration, ease: "sine.inOut", scrollTrigger: { trigger: root, start: "top 85%", once: true } })`, so it starts when first seen.
  - `"shake"`: base stays 0; only shaking develops it.
- Use the default scroller (the page's own window), so it works inside a scrolling iframe too.

**Grab and shake (own rAF spring loop, no extra libraries):**
- Springs from response (s) and damping ratio, mass 1: `k = (2π/response)²`, `c = 4π·damping/response`. Release spring: response 0.5, damping 0.72 (slight overshoot). Held rotation: response 0.28, damping 0.5.
- pointerdown (left button, one pointer only, ignore others): `setPointerCapture`, remember the grab offset (no jump to centre), set `data-held`.
- pointermove: x/y follow the pointer 1:1 through a soft rubber band `o·320 / (320 + |o|)`. Pointer velocity (px/ms) is smoothed `v = 0.7v + 0.3·(d/dt)`. Rotation springs toward `tilt + clamp(vx · 7, −20, 20)` degrees, so it swings as you shake.
- Shake bonus per move: `dist · clamp(speed / 1.2) / 2200` (dist px, speed px/ms): slow drags barely count, about 2 s of brisk shaking develops a blank fully.
- pointerup/cancel: hand the pointer velocity (×1000 → px/s) to the x/y springs, spring x, y → 0 and rotation → tilt. Stop the loop once everything is within 0.05 and nearly still. Interrupting mid-settle continues from the live values.
- Transform written as `translate3d(x, y, 0) rotate(r deg)` on `.dph-card` only.
- `"shake"` mode keyboard access: the card is `tabIndex=0`, `role="button"`, `aria-label="Shake to develop the photo: <alt>"`; Enter/Space adds 0.2 progress and kicks the spring (±260°/s rotation, ±220px/s sideways). Focus ring `2px solid #2f6bff`, offset 4px, on the frame.

**Reduced motion and cleanup:**
- Put all of the above inside `gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", …)` and return a cleanup that cancels the rAF, removes listeners and clears the inline transform/filter/opacity and data attributes; call `mm.revert()` on unmount and when `trigger`, `duration` or `tilt` change. Under reduced motion the photo shows developed, tilted, with no shake.

**Demo:** (1) one large scroll-developing photo (`--dph-w: 340px`, tilt −3); (2) a scattered stack of three small ones (220px, tilts −8 / 4 / −2, overlapping by −14% side margins, staggered top margins 40 / 0 / 64px, in a `repeat(3, minmax(0, 220px))` grid so it shrinks on a 375px phone), each a different crop of the same photo via `objectPosition` 0% / 55% / 100%; (3) a `trigger="shake"` one captioned "shake me". Mark the demo as a scroll demo so it gets room to scroll.
