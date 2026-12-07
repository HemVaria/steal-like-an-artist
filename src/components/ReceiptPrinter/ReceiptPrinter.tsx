import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useEffect, useRef } from "react";
import "./ReceiptPrinter.css";

gsap.registerPlugin(ScrollTrigger);

export interface ReceiptPrinterProps {
	children: ReactNode;
	/** Status text while the paper is feeding. */
	working?: string;
	/** Status text once it has printed. */
	done?: string;
	/** Torn-edge teeth along the bottom. */
	teeth?: number;
	/** Tooth depth in px. */
	toothDepth?: number;
	className?: string;
}

/**
 * Whatever you pass in prints out of a little machine as the reader scrolls.
 * Desktop (≥801px): GSAP scrub. Phones: CSS scroll-timeline, no JS.
 * Reduced motion or no support: shown already printed.
 */
export function ReceiptPrinter({
	children,
	working = "Printing your receipt…",
	done = "✓ Paid once. That’s it.",
	teeth = 40,
	toothDepth = 6,
	className,
}: ReceiptPrinterProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const paperRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const root = rootRef.current;
		const paper = paperRef.current;
		if (!root || !paper || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		let mm: gsap.MatchMedia | undefined;
		let cancelled = false;
		// Measure after web fonts land, or the scroll range is off.
		document.fonts.ready.then(() => {
			if (cancelled) return;
			mm = gsap.matchMedia();
			mm.add("(min-width: 801px)", () => {
				// data-* attributes, not classList: React owns className and would wipe them on re-render.
				root.dataset.gsap = "";
				gsap.fromTo(
					paper,
					{ yPercent: -100 },
					{
						yPercent: 0,
						ease: "none", // even feed; scrub's 0.8s catch-up supplies the smoothing
						scrollTrigger: {
							trigger: root,
							start: "top 90%",
							end: "top 30%",
							scrub: 0.8,
							refreshPriority: -2, // measure after any pinned sections above it
							onUpdate: ({ progress }) => {
								root.dataset.state = progress >= 0.98 ? "done" : progress > 0.02 ? "working" : "";
							},
						},
					},
				);
				return () => {
					delete root.dataset.gsap;
					delete root.dataset.state;
				};
			});
		});
		return () => {
			cancelled = true;
			mm?.revert();
		};
	}, []);

	const step = 100 / teeth;
	const edge = `polygon(0 0, 100% 0, ${Array.from(
		{ length: teeth + 1 },
		(_, i) => `${100 - i * step}% ${i % 2 ? `calc(100% - ${toothDepth}px)` : "100%"}`,
	).join(", ")})`;

	return (
		<div ref={rootRef} className={className ? `receipt-printer ${className}` : "receipt-printer"}>
			<div className="rp-machine" aria-hidden="true">
				<span className="rp-status rp-status-work">
					<i className="rp-spin" />
					{working}
				</span>
				<span className="rp-status rp-status-done">{done}</span>
				<span className="rp-slot" />
			</div>
			<div className="rp-output">
				<div ref={paperRef} className="rp-paper" style={{ clipPath: edge }}>
					{children}
				</div>
			</div>
		</div>
	);
}
