import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { PeelSticker } from "./PeelSticker";

export const meta = {
	name: "Peel Sticker",
	blurb: "A die-cut sticker you can peel back from the corner. Let go and it presses flat again, or pull it all the way off.",
	category: "Playful",
};

const face = (bg: string, color: string, size: number, extra?: CSSProperties): CSSProperties => ({
	background: bg,
	color,
	width: size,
	height: size,
	display: "grid",
	placeItems: "center",
	textAlign: "center",
	fontFamily: "system-ui, sans-serif",
	fontWeight: 800,
	lineHeight: 1,
	...extra,
});

const Smiley = () => (
	<svg width="76" height="76" viewBox="0 0 76 76" aria-label="smiley">
		<circle cx="38" cy="38" r="38" fill="#ffd23f" />
		<circle cx="26" cy="30" r="5" fill="#2b2b2b" />
		<circle cx="50" cy="30" r="5" fill="#2b2b2b" />
		<path d="M18 46c6 14 34 14 40 0" fill="none" stroke="#2b2b2b" strokeWidth="5" strokeLinecap="round" />
	</svg>
);

function Wall() {
	const spot = (l: number, t: number): CSSProperties => ({ position: "absolute", left: `${l}%`, top: `${t}%` });
	const items: { at: [number, number]; rot: number; corner: "bottom-right" | "bottom-left" | "top-right" | "top-left"; node: ReactNode }[] = [
		{ at: [6, 10], rot: -6, corner: "bottom-right", node: <div style={face("#ffd23f", "#1d1d1d", 96, { fontSize: 26, letterSpacing: -1 })}>SHIP<br />IT 🚀</div> },
		{ at: [36, 6], rot: 5, corner: "bottom-left", node: <div style={face("#fff", "#1d1d1d", 110, { fontSize: 15, borderRadius: "50%", border: "3px dashed #1d1d1d", boxSizing: "border-box", padding: 12 })}>works on my machine</div> },
		{ at: [70, 12], rot: -4, corner: "bottom-left", node: <div style={face("#2f6bff", "#fff", 90, { fontSize: 38, letterSpacing: -2 })}>404</div> },
		{ at: [10, 52], rot: 8, corner: "top-right", node: <Smiley /> },
		{ at: [40, 50], rot: -3, corner: "top-left", node: <div style={face("#1fbf75", "#fff", 100, { fontSize: 20, borderRadius: 18 })}>LGTM<br />👍</div> },
		{ at: [72, 54], rot: 6, corner: "top-left", node: <div style={face("#ff5d8f", "#fff", 86, { fontSize: 14, fontFamily: "ui-monospace, monospace" })}>git push<br />--force</div> },
	];
	return (
		<div style={{ position: "relative", height: 380, borderRadius: 22, background: "linear-gradient(160deg,#3b3f46,#1f2226)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.12), 0 18px 40px rgba(0,0,0,.25)", overflow: "hidden" }}>
			{items.map((it, i) => (
				<div key={i} style={spot(...it.at)}>
					<PeelSticker rotate={it.rot} corner={it.corner}>{it.node}</PeelSticker>
				</div>
			))}
		</div>
	);
}

function Reveal() {
	const [off, setOff] = useState(false);
	const [run, setRun] = useState(0);
	return (
		<div style={{ display: "grid", justifyItems: "center", gap: 16 }}>
			<div style={{ position: "relative", width: 260, height: 160 }}>
				<div style={{ ...face("#101418", "#9dffb8", 260, { height: 160, fontFamily: "ui-monospace, monospace", fontSize: 15, fontWeight: 600, borderRadius: 22, padding: 20, boxSizing: "border-box", lineHeight: 1.5 }) }}>
					{off ? "psst. the secret: deploy on a Friday." : "nothing here, honest."}
				</div>
				<div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
					<PeelSticker key={run} corner="top-right" peelOff rotate={-3} onPeel={() => setOff(true)}>
						<div style={face("linear-gradient(135deg,#ff9a3c,#ff4d6d)", "#fff", 180, { fontSize: 26, borderRadius: 4 })}>PEEL<br />ME OFF</div>
					</PeelSticker>
				</div>
			</div>
			<button
				onClick={() => { setOff(false); setRun((n) => n + 1); }}
				style={{ font: "600 13px system-ui", padding: "8px 14px", borderRadius: 999, border: "1px solid #ccc", background: "#fff", cursor: "pointer" }}
			>
				Stick it back
			</button>
		</div>
	);
}

export default function Demo() {
	return (
		<div style={{ display: "grid", gap: 48 }}>
			<Wall />
			<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 40, alignItems: "center", justifyItems: "center" }}>
				<PeelSticker rotate={-4} backColor="#dcdfe6">
					<div style={face("radial-gradient(circle at 30% 25%,#ffe27a,#ff9f1c)", "#3a1f00", 240, { fontSize: 44, letterSpacing: -2, borderRadius: 120 })}>
						Make it<br />work.<br />Then<br />make it<br />pretty.
					</div>
				</PeelSticker>
				<Reveal />
			</div>
		</div>
	);
}
