# Prompt: Receipt Printer component (for your own component library)

Paste this into Claude (or any coding agent) to rebuild this component from scratch.

---

Build a reusable **ReceiptPrinter** component for my component library, plus a showcase/demo page for it.

**What it does:** a small dark "printer" bar sits on top. Whatever content I pass in (a price card, an order summary, anything) is the paper, and it feeds down out of the printer's slot as the user scrolls it into view. It runs backwards when they scroll back up. The paper's bottom edge is torn (zig-zag teeth).

**Look:**
- Printer: 56px tall, 16px radius, background #222727, white 12px text, soft shadow `0 18px 30px -22px #263a3290`.
- Slot: dark pill (#0f1212, 5px tall, inset shadow) across the bottom of the printer, 16px in from each side.
- Status text top-left of the printer: while printing, a small spinning ring (11px, 1.5px border) + "Printing your receipt…"; when finished, a green (#b9d7c2) "✓ Paid once. That's it." Both texts are props.
- Paper: white, hangs from the slot (inset 18px each side, tucked 16px under the printer), clipped to a torn bottom edge built with a `clip-path: polygon(...)` zig-zag. Props for number of teeth (default 40) and tooth depth (default 6px). Drop-shadow on the wrapper (`drop-shadow(0 14px 18px #263a3226)`) so the shadow follows the torn edge.
- Content goes in through a slot / children.

**Motion:**
- Desktop (≥801px): GSAP ScrollTrigger scrub. Paper goes from `yPercent: -100` to `0`, `ease: "none"`, `scrub: 0.8`, start `"top 90%"`, end `"top 30%"`. Toggle `is-working` on the root while progress is between 0.02 and 0.98 (show the spinner text), and `is-done` at ≥0.98 (show the done text). Status texts fade 160ms with `cubic-bezier(0.23, 1, 0.32, 1)`. Wait for `document.fonts.ready` before measuring. Use `gsap.matchMedia()` and clean up on teardown.
- Phones (≤800px): no JS. Use a native CSS scroll-driven animation: `view-timeline: --receipt block` on the root, `animation-timeline: --receipt; animation-range: entry 10% entry 75%`. The paper moves in steps like a real thermal printer (hold, jump, hold: -100%, -91%, -81%, -70%, -58%, -45%, -32%, -20%, -10%, -3%, 0), and the status texts crossfade on the same timeline. Wrap it in `@supports (animation-timeline: view())`.
- Reduced motion, or no scroll-timeline support: show the receipt fully printed, with no animation.
- The printer bar is decorative (`aria-hidden="true"`). The paper content stays real, readable HTML.
- Works with several instances on one page.

**Deliverables:**
1. The component (React + TypeScript, plain CSS file).
2. A showcase page with three examples: a pricing card, an order receipt with line items, and a short "ticket" with only a few lines. Include a props table and copy-paste usage.
3. A short README listing props, dependencies (gsap) and browser support.
