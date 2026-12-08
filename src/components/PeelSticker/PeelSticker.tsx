import { useCallback, useEffect, useRef } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import "./PeelSticker.css";

export type PeelCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export interface PeelStickerProps {
	children: ReactNode;
	/** Which corner you peel from. */
	corner?: PeelCorner;
	/** Let the sticker come off completely when peeled far enough (or flicked). */
	peelOff?: boolean;
	/** Fires once when the sticker comes off (needs `peelOff`). */
	onPeel?: () => void;
	/** Resting tilt in degrees. */
	rotate?: number;
	/** Colour of the paper back. */
	backColor?: string;
	className?: string;
}

type P = [number, number];

// Keep the part of a convex polygon where sign * (n . (p - m)) >= 0.
function clip(poly: P[], nx: number, ny: number, mx: number, my: number, sign: number): P[] {
	const f = (p: P) => sign * (nx * (p[0] - mx) + ny * (p[1] - my));
	const out: P[] = [];
	poly.forEach((a, i) => {
		const b = poly[(i + 1) % poly.length];
		const fa = f(a);
		const fb = f(b);
		if (fa >= 0) out.push(a);
		if (fa >= 0 !== fb >= 0) {
			const t = fa / (fa - fb);
			out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
		}
	});
	return out;
}

const toPolygon = (pts: P[]) =>
	pts.length ? `polygon(${pts.map((p) => `${p[0].toFixed(2)}px ${p[1].toFixed(2)}px`).join(",")})` : "polygon(0px 0px)";

// Rubber band: follows 1:1 up to 85% of the limit, then resists, never passing the limit.
function soft(x: number, limit: number) {
	const a = limit * 0.85;
	const o = x - a;
	if (o <= 0) return x;
	const d = limit * 0.15;
	return a + (o * d * 0.55) / (d + 0.55 * o);
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PeelSticker({
	children,
	corner = "bottom-right",
	peelOff = false,
	onPeel,
	rotate = 0,
	backColor = "#e6e8ec",
	className,
}: PeelStickerProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const faceRef = useRef<HTMLDivElement>(null);
	const flapRef = useRef<HTMLDivElement>(null);
	const sheenRef = useRef<HTMLDivElement>(null);
	const s = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
	const raf = useRef(0);
	const timers = useRef<number[]>([]);
	const drag = useRef<{ id: number; px: number; py: number; bx: number; by: number; trail: { t: number; x: number; y: number }[] } | null>(null);
	const onPeelRef = useRef(onPeel);
	onPeelRef.current = onPeel;

	const geo = () => {
		const root = rootRef.current!;
		const W = root.offsetWidth;
		const H = root.offsetHeight;
		const cx = corner.endsWith("right") ? W : 0;
		const cy = corner.startsWith("bottom") ? H : 0;
		return { W, H, cx, cy, ox: W - cx, oy: H - cy };
	};

	// Draw the peel for the current drag vector. Returns how far the corner has travelled.
	const paint = useCallback(() => {
		const root = rootRef.current;
		const face = faceRef.current;
		const flap = flapRef.current;
		const sheen = sheenRef.current;
		if (!root || !face || !flap || !sheen) return 0;
		const { W, H, cx, cy, ox, oy } = geo();
		const { x, y } = s.current;
		const len = Math.hypot(x, y);
		let nx = 0;
		let ny = 0;
		let eff = 0;
		if (len > 0.5) {
			nx = x / len;
			ny = y / len;
			// the fold may never pass the far corner, so sideways or outward drags peel little or nothing
			const cap = 2 * (nx * (ox - cx) + ny * (oy - cy));
			if (cap > 1) eff = soft(len, cap);
		}
		if (eff < 0.5) {
			root.removeAttribute("data-peeling");
			face.style.clipPath = "";
			return 0;
		}
		const mx = cx + (nx * eff) / 2;
		const my = cy + (ny * eff) / 2;
		const rect: P[] = [[0, 0], [W, 0], [W, H], [0, H]];
		face.style.clipPath = toPolygon(clip(rect, nx, ny, mx, my, 1));
		flap.style.clipPath = toPolygon(clip(rect, nx, ny, mx, my, -1));
		// mirror the flap across the fold line: x' = (I - 2nn^T)x + 2(n.m)n
		const k = 2 * (nx * mx + ny * my);
		flap.style.transform = `matrix(${1 - 2 * nx * nx},${-2 * nx * ny},${-2 * nx * ny},${1 - 2 * ny * ny},${k * nx},${k * ny})`;
		sheen.style.transform = `translate(${mx - 300}px,${my - 300}px) rotate(${Math.atan2(ny, nx)}rad)`;
		root.setAttribute("data-peeling", "true");
		return eff;
	}, [corner]);

	const stop = () => {
		cancelAnimationFrame(raf.current);
		raf.current = 0;
	};

	// Critically-ish damped spring on x and y independently, starting from the live value and velocity.
	const springTo = useCallback(
		(tx: number, ty: number, done?: () => void, response = 0.42, damping = 0.72) => {
			stop();
			if (reduced()) {
				Object.assign(s.current, { x: tx, y: ty, vx: 0, vy: 0 });
				paint();
				done?.();
				return;
			}
			const k = (2 * Math.PI / response) ** 2;
			const c = 2 * damping * Math.sqrt(k);
			let last = performance.now();
			const step = (now: number) => {
				const dt = Math.min((now - last) / 1000, 1 / 30);
				last = now;
				const v = s.current;
				v.vx += (-k * (v.x - tx) - c * v.vx) * dt;
				v.vy += (-k * (v.y - ty) - c * v.vy) * dt;
				v.x += v.vx * dt;
				v.y += v.vy * dt;
				paint();
				if (Math.abs(v.x - tx) < 0.2 && Math.abs(v.y - ty) < 0.2 && Math.abs(v.vx) < 4 && Math.abs(v.vy) < 4) {
					Object.assign(v, { x: tx, y: ty, vx: 0, vy: 0 });
					paint();
					raf.current = 0;
					done?.();
					return;
				}
				raf.current = requestAnimationFrame(step);
			};
			raf.current = requestAnimationFrame(step);
		},
		[paint],
	);

	const later = (fn: () => void, ms: number) => {
		timers.current.push(window.setTimeout(fn, ms));
	};

	// Come off completely: freeze the peel and float away along (sx, sy).
	const tearOff = (sx: number, sy: number) => {
		const root = rootRef.current;
		if (!root || root.hasAttribute("data-off")) return;
		stop();
		const l = Math.hypot(sx, sy) || 1;
		root.style.setProperty("--pst-ox", `${(sx / l) * 90}px`);
		root.style.setProperty("--pst-oy", `${(sy / l) * 90 - 30}px`);
		root.setAttribute("data-off", "true");
		later(() => root.setAttribute("data-off", "gone"), reduced() ? 0 : 460);
		onPeelRef.current?.();
	};

	useEffect(
		() => () => {
			stop();
			timers.current.forEach(clearTimeout);
		},
		[],
	);

	const toLocal = (dx: number, dy: number) => {
		const a = (rotate * Math.PI) / 180;
		return [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)];
	};

	const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
		const root = rootRef.current!;
		if (drag.current || root.hasAttribute("data-off") || (e.pointerType === "mouse" && e.button !== 0)) return;
		stop();
		root.setPointerCapture(e.pointerId);
		root.setAttribute("data-grab", "true");
		drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, bx: s.current.x, by: s.current.y, trail: [] };
		s.current.vx = s.current.vy = 0;
	};

	const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
		const d = drag.current;
		if (!d || d.id !== e.pointerId) return;
		const [lx, ly] = toLocal(e.clientX - d.px, e.clientY - d.py);
		s.current.x = d.bx + lx;
		s.current.y = d.by + ly;
		const now = performance.now();
		d.trail.push({ t: now, x: s.current.x, y: s.current.y });
		while (d.trail.length > 2 && now - d.trail[0].t > 100) d.trail.shift();
		paint();
	};

	const end = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
		const d = drag.current;
		if (!d || d.id !== e.pointerId) return;
		drag.current = null;
		const root = rootRef.current!;
		root.removeAttribute("data-grab");
		const { W, H } = geo();
		const diag = Math.hypot(W, H);
		const eff = paint();
		const a = d.trail[0];
		const b = d.trail[d.trail.length - 1];
		let vx = 0;
		let vy = 0;
		if (a && b && b.t > a.t) {
			vx = ((b.x - a.x) / (b.t - a.t)) * 1000;
			vy = ((b.y - a.y) / (b.t - a.t)) * 1000;
		}
		const speed = Math.hypot(vx, vy);
		if (!cancelled && peelOff && (eff > 0.8 * diag || (eff > 0.3 * diag && speed > 1400))) {
			tearOff(e.clientX - d.px, e.clientY - d.py);
			return;
		}
		s.current.vx = vx;
		s.current.vy = vy;
		springTo(0, 0);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if ((e.key !== "Enter" && e.key !== " ") || e.repeat || drag.current) return;
		e.preventDefault();
		if (rootRef.current!.hasAttribute("data-off")) return;
		if (peelOff) {
			tearOff(corner.endsWith("right") ? -1 : 1, corner.startsWith("bottom") ? -1 : 1);
			return;
		}
		const { cx, cy, ox, oy } = geo();
		const tx = (ox - cx) * 0.6;
		const ty = (oy - cy) * 0.6;
		stop();
		s.current.vx = s.current.vy = 0;
		if (reduced()) {
			// no animated return: hold the peel briefly, then snap flat
			Object.assign(s.current, { x: tx, y: ty });
			paint();
			later(() => springTo(0, 0), 700);
			return;
		}
		springTo(tx, ty, () => later(() => springTo(0, 0), 260), 0.34, 0.8);
	};

	const style = { "--pst-rot": `${rotate}deg`, "--pst-back": backColor } as CSSProperties;

	return (
		<div
			ref={rootRef}
			className={`pst${className ? ` ${className}` : ""}`}
			data-corner={corner}
			style={style}
			role="button"
			tabIndex={0}
			aria-keyshortcuts="Enter Space"
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={(e) => end(e, false)}
			onPointerCancel={(e) => end(e, true)}
			onLostPointerCapture={(e) => end(e, true)}
			onKeyDown={onKeyDown}
		>
			<div className="pst-shadow">
				<div ref={faceRef} className="pst-face">
					<div className="pst-art">{children}</div>
				</div>
				<div className="pst-flapwrap" aria-hidden="true">
					<div ref={flapRef} className="pst-flap">
						<div ref={sheenRef} className="pst-sheen" />
					</div>
				</div>
				<span className="pst-curl" aria-hidden="true" />
			</div>
		</div>
	);
}
