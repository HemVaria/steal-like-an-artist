# Peel Sticker: rebuild prompt

Build a React 19 + TypeScript component `PeelSticker` (plain CSS file, no dependencies). It is a die-cut sticker that you peel back from a corner by dragging. The peeled part folds over and shows the paper back; on release it springs flat, or (optional) it comes off completely.

## Props
`children` (any node), `corner` ("top-left" | "top-right" | "bottom-left" | "bottom-right", default "bottom-right"), `peelOff` (bool, default false), `onPeel` (called once when it comes off), `rotate` (resting tilt in degrees, default 0), `backColor` (default `#e6e8ec`), `className`. Prefix every class `pst-`.

## Markup
```
.pst  (role=button, tabIndex=0, data-corner, transform: rotate(var(--pst-rot)), touch-action:none, user-select:none, cursor:grab/grabbing)
  .pst-shadow   filter: drop-shadow(0 1px 1px rgba(0,0,0,.2)) drop-shadow(0 6px 10px rgba(0,0,0,.22))
    .pst-face   background #fff; border-radius 22px; padding 10px   (this is clipped to the stuck part)
      .pst-art  display grid; place-items center; border-radius 14px; overflow hidden   (children go here, announced once)
    .pst-flapwrap (aria-hidden, absolute inset 0, display none until peeling, filter: drop-shadow(0 8px 7px rgba(0,0,0,.3)))
      .pst-flap   absolute inset 0; transform-origin 0 0; border-radius 22px; overflow hidden;
                  background: linear-gradient(135deg, rgba(255,255,255,.55), rgba(0,0,0,.05)), var(--pst-back)
        .pst-sheen 600x600 absolute at 0 0, background linear-gradient(90deg, rgba(0,0,0,.12) 0, transparent 120px, rgba(255,255,255,.45) 250px, rgba(0,0,0,.1) 300px, transparent 301px)
    .pst-curl (aria-hidden) 24x24 triangle hint
```
DOM-driven state uses data attributes set with setAttribute, never classList: `data-peeling`, `data-grab`, `data-off` ("true" while floating away, "gone" after).

## Geometry (all in the sticker's own un-rotated pixel space; W,H = offsetWidth/Height)
- C = the chosen corner point, O = the opposite corner.
- d = drag vector (pointer delta, rotated by -rotate into local space, added to the vector at grab time so a grab mid-spring continues from the live value). len = |d|, n = d/len.
- cap = 2 * n . (O - C). If cap <= 1 there is no peel (outward or sideways drags do nothing). Otherwise eff = len up to 0.85*cap, then rubber band: a = 0.85cap, D = 0.15cap, o = len - a, eff = a + (o*D*0.55)/(D + 0.55*o). So eff never passes cap and the fold never passes the far corner.
- Peel only if eff >= 0.5px. Fold line: through m = C + n*eff/2, perpendicular to n.
- Stuck part = rect clipped to the side n.(x - m) >= 0 (Sutherland-Hodgman against one half-plane); apply as `clip-path: polygon(... px)` on `.pst-face`.
- Peeled part = rect clipped to n.(x - m) <= 0; apply the same way on `.pst-flap` in its own local coordinates, then mirror it with `transform: matrix(1-2nx^2, -2nxny, -2nxny, 1-2ny^2, k*nx, k*ny)` where k = 2(n.m), transform-origin 0 0. Border-radius still rounds the corners because clip-path only clips further.
- Sheen: `transform: translate(mx-300px, my-300px) rotate(atan2(ny,nx) rad)` so its highlight band sits just before the fold.
- Update styles directly on elements each frame (no React state).

## Interaction
- pointerdown anywhere on the sticker: setPointerCapture, ignore a second pointer, ignore non-primary mouse buttons, cancel any running spring. pointermove updates d and repaints 1:1. Keep a 100ms trail of samples for release velocity (px/s).
- Release / cancel / lost capture: if `peelOff` and (eff > 0.8*diag, or eff > 0.3*diag with speed > 1400 px/s) then tear off, else spring d back to 0 with the release velocity. diag = hypot(W,H).
- Spring (rAF, per axis, semi-implicit Euler, dt capped at 1/30 s): response 0.42 s, damping ratio 0.72 (k=(2pi/response)^2, c=2*damping*sqrt(k)). Settles when |pos|<0.2 and |vel|<4. Cancel the frame on unmount.
- Tear off: freeze the peel, set `--pst-ox/oy` to 90px along the pull direction (oy minus 30px), `data-off=true`: opacity 0, transform translate(var(--pst-ox), var(--pst-oy)) rotate(rot + 10deg), transition transform and opacity 460ms cubic-bezier(.23,1,.32,1), pointer-events none; after 460ms set `data-off=gone` (visibility hidden). Call onPeel once.
- Keyboard: Enter or Space (ignore repeat). With peelOff, tear off. Otherwise spring (response .34, damping .8) to d = (O - C)*0.6, wait 260ms, spring back to 0 (response .42, damping .72).

## Hover hint
`.pst-curl`: 24px square at 4px inset from the chosen corner, clipped to the triangle whose right angle faces the sticker centre (bottom-right: polygon(0 100%,100% 0,0 0); mirror for other corners), same paper-back gradient, transform-origin at the corner. Rest: opacity 0, scale(.4). Shown (opacity 1, scale 1, 180ms cubic-bezier(.23,1,.32,1)) on `:hover` only inside `@media (hover:hover) and (pointer:fine)` and on :focus-visible, hidden while peeling.

## Accessibility and reduced motion
Root is role="button" tabIndex 0 with aria-keyshortcuts="Enter Space"; focus ring `2px solid #2f6bff`, offset 6px. The flap and curl are aria-hidden; children render once. Under `prefers-reduced-motion: reduce`: no curl, no CSS transitions, springs are replaced by an instant snap (the keyboard peel is held 700ms, then snaps flat), tear-off hides instantly.

## Demo
1. A dark laptop-lid panel (380px tall, gradient #3b3f46 to #1f2226, radius 22) with six stickers at different tilts and corners: yellow "SHIP IT", dashed round "works on my machine", blue "404", an SVG smiley, green "LGTM", pink mono "git push --force".
2. One big orange 240px round sticker.
3. A "peel me off" sticker (peelOff, corner top-right) over a dark card whose message appears once it is off, plus a button that remounts it.
