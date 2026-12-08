import { type CSSProperties, type MouseEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import "./PullCordLamp.css";

export interface PullCordLampProps {
	/** Controlled state. Leave undefined to let the lamp manage itself. */
	on?: boolean;
	/** Starting state when uncontrolled. */
	defaultOn?: boolean;
	onChange?: (on: boolean) => void;
	/** Accessible name of the switch. */
	label?: string;
	/** Width of the shade in px; everything else scales with it. */
	size?: number;
	/** Colour of the bulb, halo and light cone. */
	lightColor?: string;
	className?: string;
	style?: CSSProperties;
}

const RUBBER_FROM = 60; // px of 1:1 pull before resistance kicks in
const THRESHOLD = 40; // px of (visible) pull that clicks the lamp on release
const TUG_SPEED = 0.45; // px/ms downward at release that counts as a quick tug
const SLOP = 4; // px before a press becomes a drag

// Pull spring: a little overshoot (damping ratio 0.5). Swing: a loose pendulum (ratio 0.12).
const PULL_K = 520;
const PULL_C = 2 * 0.5 * Math.sqrt(PULL_K);
const SWING_K = 60;
const SWING_C = 2 * 0.12 * Math.sqrt(SWING_K);

const rubber = (d: number) =>
	d <= RUBBER_FROM ? d : RUBBER_FROM + ((d - RUBBER_FROM) * 120 * 0.55) / (120 + 0.55 * (d - RUBBER_FROM));
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Hanging lamp whose pull cord is a real switch: drag the bead down and let go
 * (or tug it, click it, Space/Enter) to turn the light on and off.
 */
export function PullCordLamp({
	on,
	defaultOn = false,
	onChange,
	label = "Light",
	size = 120,
	lightColor = "#ffcf7a",
	className,
	style,
}: PullCordLampProps) {
	const [inner, setInner] = useState(defaultOn);
	const isOn = on ?? inner;

	const rootRef = useRef<HTMLDivElement>(null);
	const cordRef = useRef<HTMLDivElement>(null);
	const stringRef = useRef<HTMLSpanElement>(null);
	const beadRef = useRef<HTMLButtonElement>(null);

	// Physics state lives in a ref: it changes every frame and must not re-render.
	const sim = useRef({ y: 0, vy: 0, a: 0, va: 0, raf: 0, last: 0, kick: 1 });
	const drag = useRef<{
		id: number;
		x0: number;
		y0: number;
		from: number;
		raw: number;
		moved: boolean;
		samples: { t: number; y: number }[];
	} | null>(null);
	const swallowClick = useRef(false);

	useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

	const toggle = () => {
		const next = !isOn;
		if (on === undefined) setInner(next);
		onChange?.(next);
	};

	const paint = () => {
		const { y, a } = sim.current;
		const len = stringRef.current?.offsetHeight || 1;
		if (cordRef.current) cordRef.current.style.transform = `rotate(${a}deg)`;
		if (stringRef.current) stringRef.current.style.transform = `scaleY(${Math.max(0.5, (len + y) / len)})`;
		if (beadRef.current) beadRef.current.style.transform = `translate(-50%, -50%) translateY(${y}px)`;
	};

	const step = (now: number) => {
		const s = sim.current;
		const dt = Math.min((now - s.last) / 1000, 1 / 30);
		s.last = now;
		// Small fixed substeps keep the stiff pull spring stable at any frame rate.
		for (let t = 0; t < dt; t += 1 / 240) {
			const h = Math.min(1 / 240, dt - t);
			if (!drag.current) {
				s.vy += (-PULL_K * s.y - PULL_C * s.vy) * h;
				s.y += s.vy * h;
			}
			s.va += (-SWING_K * s.a - SWING_C * s.va) * h;
			s.a += s.va * h;
		}
		const settled = Math.abs(s.y) < 0.1 && Math.abs(s.vy) < 1 && Math.abs(s.a) < 0.05 && Math.abs(s.va) < 0.5;
		if (settled && !drag.current) {
			Object.assign(s, { y: 0, vy: 0, a: 0, va: 0, raf: 0 });
			paint();
			return;
		}
		paint();
		s.raf = requestAnimationFrame(step);
	};

	const run = () => {
		const s = sim.current;
		if (s.raf) return;
		s.last = performance.now();
		s.raf = requestAnimationFrame(step);
	};

	const release = (vy: number) => {
		const s = sim.current;
		s.vy = vy; // hand the finger's speed to the spring so there is no seam
		s.kick = -s.kick; // alternate the swing direction so it feels less canned
		s.va += 110 * s.kick;
		run();
	};

	const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
		if (drag.current || !e.isPrimary || e.button !== 0) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		swallowClick.current = false;
		const s = sim.current;
		// Grab from where the bead is right now, even mid-bounce.
		drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: s.y, raw: 0, moved: false, samples: [] };
		s.vy = 0;
	};

	const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
		const d = drag.current;
		if (!d || e.pointerId !== d.id) return;
		const dx = e.clientX - d.x0;
		d.raw = d.from + e.clientY - d.y0;
		if (!d.moved && Math.hypot(dx, e.clientY - d.y0) < SLOP) return;
		d.moved = true;
		const now = performance.now();
		d.samples.push({ t: now, y: d.raw });
		while (d.samples.length > 2 && now - d.samples[0].t > 80) d.samples.shift();
		if (rootRef.current) rootRef.current.dataset.armed = String(d.raw >= THRESHOLD);
		if (reducedMotion()) return;

		const s = sim.current;
		s.y = d.raw >= 0 ? rubber(d.raw) : -rubber(-d.raw) * 0.15; // pushing up barely moves it
		const len = (stringRef.current?.offsetHeight || 1) + s.y;
		const target = Math.max(-35, Math.min(35, (Math.atan2(dx, len) * 180) / Math.PI));
		s.va = (target - s.a) * 60; // carried into the swing on release
		s.a = target;
		paint();
		run();
	};

	const endDrag = (e: PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
		const d = drag.current;
		if (!d || e.pointerId !== d.id) return;
		drag.current = null;
		delete rootRef.current?.dataset.armed;
		if (!d.moved) return; // a plain press: the click handler takes it from here
		swallowClick.current = true;

		const first = d.samples[0];
		const lastS = d.samples[d.samples.length - 1];
		const speed = first && lastS && lastS.t > first.t ? (lastS.y - first.y) / (lastS.t - first.t) : 0; // px/ms
		if (!cancelled && (d.raw >= THRESHOLD || (speed > TUG_SPEED && d.raw > 10))) toggle();
		if (reducedMotion()) return;
		release(Math.max(-3000, Math.min(3000, speed * 1000)));
	};

	const onClick = (e: MouseEvent<HTMLButtonElement>) => {
		// Keyboard clicks (detail 0) are never the tail end of a drag.
		if (swallowClick.current && e.detail !== 0) {
			swallowClick.current = false;
			return;
		}
		toggle();
		if (!reducedMotion()) release(sim.current.vy + 900); // a short auto-tug of about 30px
	};

	return (
		<div
			ref={rootRef}
			className={className ? `pcl ${className}` : "pcl"}
			data-on={isOn ? "true" : "false"}
			style={{ ...style, fontSize: size / 10, "--pcl-light": lightColor } as CSSProperties}
		>
			<span className="pcl-halo" aria-hidden="true" />
			<span className="pcl-cone" aria-hidden="true" />
			<svg className="pcl-lamp" viewBox="0 0 120 100" aria-hidden="true">
				<line className="pcl-wire" x1="60" y1="0" x2="60" y2="34" />
				<rect className="pcl-cap" x="52" y="30" width="16" height="12" rx="2.5" />
				<path className="pcl-shade" d="M14 92C14 62 34 40 60 40S106 62 106 92Z" />
				<path className="pcl-shine" d="M24 84C25 66 36 52 52 47" />
				<ellipse className="pcl-lip" cx="60" cy="92" rx="46" ry="4.5" />
				<circle className="pcl-bulb" cx="60" cy="93" r="8.5" />
			</svg>
			<div ref={cordRef} className="pcl-cord">
				<span ref={stringRef} className="pcl-string" aria-hidden="true" />
				<button
					ref={beadRef}
					type="button"
					role="switch"
					aria-checked={isOn}
					aria-label={label}
					className="pcl-bead"
					onPointerDown={onPointerDown}
					onPointerMove={onPointerMove}
					onPointerUp={(e) => endDrag(e, false)}
					onPointerCancel={(e) => endDrag(e, true)}
					onClick={onClick}
				/>
			</div>
		</div>
	);
}
