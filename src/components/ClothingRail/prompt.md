# Prompt: Clothing Rail

Build a React + TypeScript component `ClothingRail` with plain CSS (no Tailwind, no dependencies besides React). It is a shop-window rail of hanging clothes: pieces rest side-on, turn to face you on hover/focus/tap, their neighbours swing, a hanger can be dragged along the rail, and a click lifts the piece into a full-screen detail view you can spin to see the back. Narrow screens get a swipe carousel.

## Props
- `items: { id; name; description?; kind?: "tee"|"knit"|"hoodie"|"shirt"|"jacket"|"coat"; color?; trim?; image?; backImage?; sideImage?; tag?; details?: string[] }[]`. Without `image` the piece is drawn in SVG from `kind` + `color` (trim defaults to color darkened 12%).
- `eyebrow`, `heading`, `caption` (shown while nothing faces front), `action` (node under the caption), `autoplay = false`, `interval = 2600`, `hanger: "wood"|"matte"|"none" = "wood"`, `labels = { front, back, close, show }`, `onOpenChange(index|null)`, plus any `<section>` props.
- Theme with CSS variables on the root: `--crail-bg #fff`, `--crail-fg #0a0a0a`, `--crail-muted #737373`, `--crail-card #fff`, `--crail-ring #0a0a0a`, `--crail-steel #8a8f98`. The dialog is a DOM child, so it inherits them.

## Drawing (200 × 310 viewBox, `preserveAspectRatio="xMidYMin meet"`)
- Each kind has front and back art: body path, two sleeves, optional hood/under-collar, ribs, tonal panels (`color-mix(in oklab, color, white|black)` by ±t), seams (black .22, .8px), dashed stitches (color +35% white, `1.6 1.4`), folds (blurred 2.4 black .22 4px strokes + white .1 highlights shifted 2.2px), buttons and cord tips.
- Shading inside a silhouette clipPath: horizontal volume gradient (black .34 → white .07 centre → black .38), vertical drape gradient (white .16 top → black .2 bottom), and fractal-noise grain at .16 opacity, multiply.
- Side-on view: narrow body + sleeve shapes (hem per kind: tee 240, knit 232, hoodie 234, shirt 244, jacket 234, coat 296), with a cloth displacement filter (noise .016/.028, scale 2.6).
- Hanger: wood gradient #c9967a → #7a3f22 → #4a2414 with repeating grain, chrome hook (#c4c4c4 / white / #3e3e3e). Matte uses currentColor = fg at 85%.
- Hood and under-collar fill via `style={{ fill: "var(--crail-garment)" }}`: SVG presentation attributes don't resolve `var()`.
- A blurred black silhouette (CSS mask of the outline as an SVG data URL, opacity .16) is the floor shadow; a second masked black layer darkens the face by `1 - lambert(angle)`, where `lambert = .66 + .34·max(0, sin·.42 + cos·.91)`.

## Layout
- Piece box is `h × h·200/310`. Rest angle -70° (`perspective(1100px) rotateY`). Footprint on the rail = `h·aspect·(sideW + (.94 - sideW)·smoothstep(1 - angle/-70))`; sideW .23–.33 per kind (.4 for photos, .3 with a side photo). Gap .035·h.
- `h = min(400, fit)` where fit fills the width; if fit < 200 switch to carousel with `h = min(340, max(220, width·.86))`, the front piece centred and dots below (6px, active 24px wide).
- Rail: steel cylinder of radius max(3, 4.6/310·h) at `y = .07h + 10`, with a blurred shadow, brushed overlay and two 16 × 28 brackets.
- Side face fades out between turn progress .44–.56 while the front face fades in; side face also turns to -84°.

## Physics (rAF, 2 substeps, dt ≤ 34ms, stops when settled)
- x: spring k 130, damping 2√130·.86 toward target (none for 900ms after a drag, so it drifts with damping 3.2).
- turn: k 150, damping 2√150·.78. Swing: -24·swing - 2.1·v - accel·.0045, clamped ±12°. Tag: k 46 toward swing·.6, damping 3.4, clamped ±30°. Drape skewX = clamp(-vswing·.018, ±5)°.
- Neighbours can't overlap (min gap = half footprints + .012h), two passes, sharing velocity on contact. Rail ends bounce at 30%.
- First appearance: a staggered brush (impulse 46 - 2.5i at 120 + 55i ms). Turning a piece kicks its neighbours ±30, the old one's ±14.

## Interaction
- Mouse hover picks the nearest piece (keeps the front one while the cursor is over its wider face); leaving resets. Drag > 6px horizontally grabs a hanger (rail) or swipes (carousel: > 40px or > .45 px/ms flick steps one).
- Touch: first tap turns to front, second opens. Keyboard: roving tabindex, ←/→/Home/End, Enter opens.
- Autoplay advances every `interval` (first after 1100ms) until any interaction.
- Detail: native `<dialog>` via `showModal()`. Scrim bg at 90% + blur 24px, fades 300ms. The figure flies from the rail rect (680ms, `cubic-bezier(.22,.85,.3,1)`, lifts up to 90px with a ±2.5° tilt at the midpoint) and back on close (560ms, `cubic-bezier(.45,0,.55,1)`). Esc is caught on `cancel` to play the close. Drag spins (0.45°/px, spring k 90), Front/Back buttons and ←/→ turn it. Info column fades/rises 8px after 150ms. Two columns (`1fr 22rem`) from 768px.

## Reduced motion
No springs, swings, autoplay or flights: pieces snap, the dialog appears in place, caption fade and transitions off.
