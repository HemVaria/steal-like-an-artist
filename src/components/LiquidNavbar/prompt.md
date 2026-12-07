# Prompt: Liquid Navbar

Build a React + TypeScript navbar component called `LiquidNavbar` with plain CSS (no Tailwind, no dependencies besides React). It is a horizontal pill of "water": the active item sits in a liquid drop that stretches toward the item you pick, splits into droplets on long jumps, and merges back with a ripple.

## Props
- `items: { label; href?; icon?: ReactNode; fx?: "plane" | "drop" | "spin" | "glow" | "wave" | "pop" | "none" }[]`: an item with `href` renders `<a>`, otherwise `<button type="button">`. Default `fx` is `"pop"` when there is an icon.
- `defaultActive = 0`, `active` (controlled), `onChange(index, item)`.
- `tone: "light" | "dark"` (default light), `compact?: boolean`, `sound = false`, `label = "Main"` (the nav's aria-label), `className`, `style`.
- Export a `LiquidIcons` set: home (house with a door path `.nv-door`), globe, plane, drop, user. 24×24 viewBox, drawn at 18px, stroke 1.8, round caps/joins, `currentColor`, `aria-hidden`.

## Layout and colours
- `nav`: `inline-flex`, gap 2px, padding 6px, radius 999px, `isolation: isolate`, system UI font, `user-select: none`.
- Items: 42px tall, padding `0 16px` (13px when compact), gap 8px, 14px / weight 500 / letter-spacing -0.01em, radius 999px, colour transition .25s. Focus ring `2px solid #00A2FF`, offset 2px. The active item gets `aria-current="page"`.
- Light tone: tint `rgba(255,255,255,.14)`, text `#0B132B`, soft text `rgba(11,19,43,.6)`, rim `rgba(255,255,255,.7)`.
- Dark tone: tint `rgba(10,18,40,.26)`, text `#F1F7FF`, soft text `rgba(241,247,255,.66)`, rim `rgba(255,255,255,.34)`.
- Glass layer (absolute, inset 0, z -2): tint background, `backdrop-filter: blur(10px) saturate(1.2) brightness(1.08)`, shadows `inset 0 1px 1px rim, inset 0 0 0 1px rgba(255,255,255,.2), 0 12px 32px -14px rgba(0,40,90,.5), 0 2px 6px rgba(0,40,90,.1)`.
- In Chromium only (UA check plus `CSS.supports("backdrop-filter","url(#a)")`), swap to `backdrop-filter: url(#lnav-refract) blur(2px) …`. The SVG filter: `feTurbulence fractalNoise baseFrequency "0.006 0.02" numOctaves 2 seed 7` → `feGaussianBlur 2` → `feDisplacementMap scale 60 (R/G)`.
- Under 520px, labels collapse to icons (visually hidden, still read aloud) unless `compact={false}`.

## The water (WebGL)
- A canvas sits 14px outside the pill on every side (PAD = 14), DPR capped at 2, drawn with one full-screen triangle and a fragment shader.
- Shader: a signed-distance pill (rounded box) plus up to six capsule "blobs" smooth-unioned (smin k = 13). A height field (pill lens ×2.4, drop lens ×7.5, plus ripples, cursor meniscus and slow ambient waves) gives normals. Shade it with two specular lights (powers 70 and 22), fresnel iridescence, caustics inside the drop, a soft drop shadow 5px below, and premultiplied alpha.
- Ripples: up to 6, each `{x, y, age, amp}`; the wave travels at 240px/s, decays `exp(-age*1.7)`, and dies after 2.4s.

## The physics (rAF loop)
- Two bodies (head and tail) chase the target centre. The lead spring is k 210, damping 25; the tail is k 72, damping 13 and held back (×0.08) for 70ms. They bounce off the pill ends (velocity ×-0.25) and squash vertically (`sy` spring k 280, damping 9; it stretches by up to 20% at 1500px/s).
- When the neck between head and tail breaks, spawn 3 droplets (at 30%, 50% and 72% of the gap, radius 5–8). They spring to the target (k 70–160) and shrink by 26px/s once they're over it.
- On settle, add a ripple at the target (amp 1.2 after a split, otherwise 0.7). A tap adds amp 0.8 where the pointer went down. Hovering with a mouse lifts a meniscus (fades in at dt×7).
- Pause the loop off-screen (IntersectionObserver) and when the tab is hidden. Re-measure on resize (ResizeObserver, width changes only).
- No WebGL, or the context is lost: hide the canvas and show a CSS drop pill (white radial gradient + `rgba(255,255,255,.38)`, inset highlights, `0 6px 16px -6px rgba(0,70,140,.45)`), positioned with translateX/width/scaleY from the same physics.

## Icon scenes (CSS keyframes, replayed by re-keying the icon on each tap)
- pop .5s overshoot; plane 1.15s (flies off up-right, re-enters from the left, with a 46px white trail at -22°); drop .95s (falls, squashes 1.3×0.68, two 4px splash dots, plus a delayed ripple at 430ms); spin 1s rotateY 360° at perspective 80px; glow .8s hop + the house door fills `#FFF3A8` → `rgba(126,232,255,.6)`; wave .9s ±15° wobble.
- The active icon rests at `translateY(-1px) scale(1.08)` (transition .45s `cubic-bezier(.3,1.6,.5,1)`).

## Keyboard, sound, motion
- Left/right arrows move the selection (wrapping) and focus.
- `sound`: a 180ms sine "plip" (420–500Hz rising to 1500Hz, gain peaks at 0.16).
- `prefers-reduced-motion`: the drop jumps without springing, there are no ripples, droplets or ambient waves, and the icon scenes are off. The loop only runs when something changes.
