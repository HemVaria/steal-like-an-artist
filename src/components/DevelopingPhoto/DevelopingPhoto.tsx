import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type CSSProperties, useEffect, useRef } from "react";
import "./DevelopingPhoto.css";

gsap.registerPlugin(ScrollTrigger);

export interface DevelopingPhotoProps {
	src: string;
	/** Real alt text: the photo is a real <img> whatever state it is in. */
	alt: string;
	/** Handwritten line on the thick bottom border. */
	caption?: string;
	/** Resting tilt in degrees. */
	tilt?: number;
	/** What develops it: scrolling it into view, shaking it, or on its own once it is in view. */
	trigger?: "scroll" | "shake" | "load";
	/** Seconds to develop for trigger="load". */
	duration?: number;
	/** CSS object-position, to crop the square window onto a different part of the photo. */
	objectPosition?: string;
	className?: string;
	style?: CSSProperties;
}

// Shaking: px of fast pointer travel for a full develop from blank.
const SHAKE_PX = 2200;
// Spring from Apple-style response (s) + damping ratio, mass 1.
const spring = (response: number, damping: number) => ({ k: (2 * Math.PI / response) ** 2, c: (4 * Math.PI * damping) / response });
const SETTLE = spring(0.5, 0.72); // release: a little overshoot, because a shake preceded it
const WOBBLE = spring(0.28, 0.5); // rotation lagging the hand while held
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const rubber = (o: number, d = 320) => (o * d) / (d + Math.abs(o));

/** Blank → murky → low-contrast, warm and washed-out → the real photo. */
function paint(img: HTMLImageElement, murk: HTMLElement, p: number) {
	murk.style.opacity = String((1 - clamp(p / 0.55)) ** 1.5);
	// sepia after saturate, so the half-developed stage reads warm rather than grey.
	img.style.filter = `saturate(${0.15 + 0.85 * p}) contrast(${0.45 + 0.55 * p}) sepia(${0.9 * (1 - p) ** 0.7}) brightness(${1.12 - 0.12 * p})`;
}

/**
 * An instant photo whose picture develops as it scrolls in (or as you shake it).
 * Grab and shake it: it follows the pointer, swings on a spring and develops faster.
 * Reduced motion: shown developed, no shake.
 */
export function DevelopingPhoto({
	src,
	alt,
	caption,
	tilt = -2,
	trigger = "scroll",
	duration = 4,
	objectPosition,
	className,
	style,
}: DevelopingPhotoProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const cardRef = useRef<HTMLDivElement>(null);
	const imgRef = useRef<HTMLImageElement>(null);
	const murkRef = useRef<HTMLSpanElement>(null);

	useEffect(() => {
		const root = rootRef.current;
		const card = cardRef.current;
		const img = imgRef.current;
		const murk = murkRef.current;
		if (!root || !card || !img || !murk) return;

		const mm = gsap.matchMedia();
		mm.add("(prefers-reduced-motion: no-preference)", () => {
			// Progress = what the trigger gives (scroll / timed) + what shaking added.
			const base = { v: 0 };
			let bonus = 0;
			const render = () => {
				const p = clamp(base.v + bonus);
				paint(img, murk, p);
				// data-*, not classList: React owns className.
				root.dataset.state = p >= 0.995 ? "developed" : p > 0 ? "developing" : "blank";
			};
			render();

			if (trigger === "scroll") {
				gsap.to(base, {
					v: 1,
					ease: "none",
					onUpdate: render,
					scrollTrigger: { trigger: root, start: "top 85%", end: "top 25%", scrub: 0.6, refreshPriority: -2 },
				});
			} else if (trigger === "load") {
				gsap.to(base, {
					v: 1,
					duration,
					ease: "sine.inOut",
					onUpdate: render,
					scrollTrigger: { trigger: root, start: "top 85%", once: true },
				});
			}

			// ── Grab and shake: x/y follow the pointer, rotation swings on a spring. ──
			let x = 0, y = 0, r = tilt, vx = 0, vy = 0, vr = 0;
			let held: number | null = null;
			let ox = 0, oy = 0, lastX = 0, lastY = 0, lastT = 0, pvx = 0, pvy = 0; // pointer velocity, px/ms
			let raf = 0, prev = 0;

			const draw = () => {
				card.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${r}deg)`;
			};
			const tick = (t: number) => {
				const dt = Math.min(0.032, (t - (prev || t)) / 1000) || 1 / 60;
				prev = t;
				if (held !== null) {
					const target = tilt + clamp(pvx * 7, -20, 20);
					vr += (-WOBBLE.k * (r - target) - WOBBLE.c * vr) * dt;
					r += vr * dt;
				} else {
					vx += (-SETTLE.k * x - SETTLE.c * vx) * dt;
					vy += (-SETTLE.k * y - SETTLE.c * vy) * dt;
					vr += (-SETTLE.k * (r - tilt) - SETTLE.c * vr) * dt;
					x += vx * dt;
					y += vy * dt;
					r += vr * dt;
				}
				draw();
				const rest = Math.abs(x) + Math.abs(y) + Math.abs(r - tilt) < 0.05 && Math.abs(vx) + Math.abs(vy) + Math.abs(vr) < 0.5;
				if (held === null && rest) {
					x = y = vx = vy = vr = 0;
					r = tilt;
					draw();
					raf = 0;
					return;
				}
				raf = requestAnimationFrame(tick);
			};
			const wake = () => {
				if (!raf) {
					prev = 0;
					raf = requestAnimationFrame(tick);
				}
			};
			const addShake = (amount: number) => {
				if (base.v + bonus >= 1) return;
				bonus = Math.min(1, bonus + amount);
				render();
			};

			const down = (e: PointerEvent) => {
				if (held !== null || e.button !== 0) return; // one pointer at a time
				held = e.pointerId;
				card.setPointerCapture(e.pointerId);
				ox = e.clientX - x; // keep the grab offset
				oy = e.clientY - y;
				lastX = e.clientX;
				lastY = e.clientY;
				lastT = e.timeStamp;
				pvx = pvy = 0;
				root.dataset.held = "";
				wake();
			};
			const move = (e: PointerEvent) => {
				if (e.pointerId !== held) return;
				const dt = Math.max(1, e.timeStamp - lastT);
				const dx = e.clientX - lastX;
				const dy = e.clientY - lastY;
				pvx = pvx * 0.7 + (dx / dt) * 0.3;
				pvy = pvy * 0.7 + (dy / dt) * 0.3;
				x = rubber(e.clientX - ox);
				y = rubber(e.clientY - oy);
				// Only brisk movement counts as shaking, not a slow drag.
				const dist = Math.hypot(dx, dy);
				addShake((dist * clamp(dist / dt / 1.2)) / SHAKE_PX);
				lastX = e.clientX;
				lastY = e.clientY;
				lastT = e.timeStamp;
			};
			const up = (e: PointerEvent) => {
				if (e.pointerId !== held) return;
				held = null;
				delete root.dataset.held;
				// Hand the hand's velocity to the spring so there is no seam on release.
				vx = pvx * 1000;
				vy = pvy * 1000;
				wake();
			};
			const key = (e: KeyboardEvent) => {
				if (e.key !== "Enter" && e.key !== " ") return;
				e.preventDefault();
				vr += 260 * (Math.random() < 0.5 ? -1 : 1);
				vx += 220 * (Math.random() < 0.5 ? -1 : 1);
				addShake(0.2);
				wake();
			};

			card.addEventListener("pointerdown", down);
			card.addEventListener("pointermove", move);
			card.addEventListener("pointerup", up);
			card.addEventListener("pointercancel", up);
			card.addEventListener("keydown", key);
			root.dataset.live = "";
			draw();

			return () => {
				cancelAnimationFrame(raf);
				card.removeEventListener("pointerdown", down);
				card.removeEventListener("pointermove", move);
				card.removeEventListener("pointerup", up);
				card.removeEventListener("pointercancel", up);
				card.removeEventListener("keydown", key);
				card.style.transform = img.style.filter = murk.style.opacity = "";
				delete root.dataset.live;
				delete root.dataset.held;
				delete root.dataset.state;
			};
		});
		return () => mm.revert();
	}, [trigger, duration, tilt]);

	return (
		<div
			ref={rootRef}
			className={className ? `dph ${className}` : "dph"}
			style={{ "--dph-tilt": `${tilt}deg`, ...style } as CSSProperties}
		>
			<div
				ref={cardRef}
				className="dph-card"
				// Shake mode needs a keyboard way in: Enter/Space gives it a shake.
				tabIndex={trigger === "shake" ? 0 : undefined}
				role={trigger === "shake" ? "button" : undefined}
				aria-label={trigger === "shake" ? `Shake to develop the photo: ${alt}` : undefined}
				aria-keyshortcuts={trigger === "shake" ? "Enter Space" : undefined}
			>
				<figure className="dph-frame">
					<div className="dph-window">
						<img ref={imgRef} className="dph-img" src={src} alt={alt} draggable={false} style={{ objectPosition }} />
						<span ref={murkRef} className="dph-murk" aria-hidden="true" />
						<span className="dph-sheen" aria-hidden="true" />
					</div>
					{caption && <figcaption className="dph-caption">{caption}</figcaption>}
				</figure>
			</div>
		</div>
	);
}
