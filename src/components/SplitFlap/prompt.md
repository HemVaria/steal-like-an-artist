# Split Flap: rebuild prompt

Build a React 19 + TypeScript component `SplitFlap`: a mechanical split-flap (departure board) display. Plain CSS file, no dependencies, no web fonts. Prefix every class `sfl-`.

## Props
- `text?: string | string[]` one line or several lines (ignored when `cycle` is set)
- `length?: number` cells per line, default = longest line; shorter lines are padded with blanks, longer ones are cut
- `flipMs = 70` time of one flip step
- `stagger = 40` extra start delay per column in ms (cell at column c starts after c * stagger)
- `charset = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/!?&"` flip order; a blank is always forced to index 0 and duplicates removed. Input chars not in the set are tried upper-cased, else shown as blank
- `cycle?: { messages: (string | string[])[]; intervalMs = 4000 }` rotates by itself (each message is a line or an array of lines)
- `theme = "dark" | "light"` (data-theme attribute), `size = 56` max glyph size in px, `className`

## Markup
`.sfl-wrap` (container-type inline-size, text-align center) > `.sfl-board` (inline-flex column, gap 0.07em, padding 0.3em 0.35em, radius 0.22em) > a visually hidden `.sfl-sr` span (`aria-live="polite" aria-atomic="true"`, text = lines joined with ", ", 1px clip) + one `.sfl-line` (flex, gap 0.06em, `aria-hidden`) per line > `.sfl-cell` per character (`aria-hidden`).

Cell: width 0.62em, height 1.1em, `perspective: 6em`, radius 0.06em. Children (all `.sfl-half`: absolute, height 50%, overflow hidden, backface-visibility hidden):
- `.sfl-top` static top: shows the NEW char
- `.sfl-bot` static bottom: shows the PREVIOUS char
- `.sfl-flap-top` (only after the first step): shows the previous char, transform-origin 50% 100%, animation `rotateX(0 -> -90deg)` over flipMs/2, easing cubic-bezier(.5,0,1,.7), fill both
- `.sfl-flap-bot`: shows the NEW char, transform-origin 50% 0, `rotateX(90deg -> 0)` over flipMs/2, delay flipMs/2, easing cubic-bezier(0,.3,.4,1), fill both

Both flaps are re-created each step with a changing React `key` so the animation restarts. Each flap has an `::after` overlay in the shade colour animating opacity 0 -> 0.5 (top, as it falls) and 0.5 -> 0 (bottom, as it lands).
Glyph: `.sfl-ch` is absolute, height 200% of its half (= whole cell), `display:grid; place-items:center`, font-size 0.86em; in bottom halves `top: -100%` so each half shows its half of the glyph.
Hairline: `::after` on the cell, 0.03em high at 50%, colour `--sfl-split`, plus a `0 0.015em 0 --sfl-rim` highlight, z-index 5.
Bevel: each half `box-shadow: inset 0 0 0 1px var(--sfl-rim), inset 0 0 0.12em rgba(0,0,0,.25)`.

## Colours (CSS variables on `.sfl-board`)
Dark: housing `linear-gradient(#1b1b1d,#101011)`, edge #000, rim rgba(255,255,255,.08), top face `linear-gradient(#303034,#222225)`, bottom face `linear-gradient(#1b1b1e,#28282c)`, ink #f3e3a6 (warm cream-yellow), split rgba(0,0,0,.85), shade #000. Board shadow: `0 0 0 1px edge, inset 0 1px 0 rim, 0 .3em .8em rgba(0,0,0,.35)`.
Light: housing `linear-gradient(#f1ede2,#e2dccd)`, edge #b9b09b, rim rgba(255,255,255,.9), top `linear-gradient(#fff,#f3efe4)`, bottom `linear-gradient(#ebe6d9,#f7f4eb)`, ink #1d1b17, split rgba(60,50,30,.45), shade #3a3224.
Font: `ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", "Courier New", monospace`, weight 700.

## Sizing
Board `font-size: min(var(--sfl-size), 100cqw / (n * 0.68 + 1.4))` so n cells always fit the container (including a 375px phone, no horizontal scroll). `--sfl-n`, `--sfl-size`, `--sfl-ms` are set inline. Fallback for browsers without container query units: the board simply uses `--sfl-size` and may overflow; wrap it in `overflow-x:auto` if that matters.

## Stepper (per cell, in JS)
Cell state `{cur, prev, tick}` (indexes into the charset array) plus a ref holding the current index. Effect keyed on [target, charset, flipMs, delay, reduce]: after `delay` ms (column * stagger), loop with setTimeout every flipMs: if cur === target stop; else prev = cur, cur = (cur + 1) % charset.length (the wheel only turns forward, wrapping), tick++. The cleanup clears the timer. When the target changes mid-flip the effect re-runs and continues from the index the cell is on (never restarts from blank). First mount starts at blank so the text ripples in. Worst case is 44 steps, about 3 s at 70 ms.

## Cycle
`setInterval(intervalMs)` advances the message index; cleared on unmount.

## Reduced motion
`matchMedia("(prefers-reduced-motion: reduce)")` (listen for changes): cells jump straight to the target with no timers, flaps are `display:none` in CSS too, and `cycle` stops rotating (shows the first message).

## Demo ideas
1. Dark departures board: 4 rows of `HH:MM DESTINATION STATUS` in 24 cells, status rotating every 4 s.
2. Big 2-line headline (14 cells, size 64) cycling through phrases every 4.5 s.
3. Light theme, one line, 15 cells, stagger 60, cycling greetings.
