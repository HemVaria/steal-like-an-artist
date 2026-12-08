import { useState } from "react";
import { PullCordLamp } from "./PullCordLamp";

export const meta = {
	name: "Pull Cord Lamp",
	blurb: "A dark/light switch you pull: tug the little cord and the lamp clicks on, glows warm, and the cord bounces back.",
	category: "Controls",
};

const ease = "400ms cubic-bezier(0.23, 1, 0.32, 1)";

function ReadingCard() {
	const [light, setLight] = useState(true);
	return (
		<div
			style={{
				position: "relative",
				overflow: "hidden",
				borderRadius: 20,
				padding: "0 28px 32px",
				background: light ? "#f6f1e7" : "#15181c",
				color: light ? "#2a2722" : "#c9ccd1",
				transition: `background-color ${ease}, color ${ease}`,
				textAlign: "center",
			}}
		>
			<PullCordLamp on={light} onChange={setLight} label="Reading light" size={110} />
			<h3 style={{ position: "relative", margin: "4px 0 8px", fontSize: 20 }}>Chapter 3: The quiet hour</h3>
			<p style={{ position: "relative", margin: "0 auto", maxWidth: 300, fontSize: 14, lineHeight: 1.6 }}>
				{light
					? "The page is lit. Pull the cord to dim the room."
					: "Lights out. Pull the cord when you want to keep reading."}
			</p>
		</div>
	);
}

function Header() {
	const [dark, setDark] = useState(false);
	return (
		<div
			style={{
				display: "flex",
				alignItems: "flex-start",
				gap: 20,
				height: 56,
				padding: "0 18px",
				borderRadius: 14,
				background: dark ? "#1b1e23" : "#fff",
				color: dark ? "#e8e9eb" : "#1b1e23",
				boxShadow: "0 1px 0 rgb(0 0 0 / 0.08), 0 8px 24px -16px rgb(0 0 0 / 0.3)",
				transition: `background-color ${ease}, color ${ease}`,
				fontSize: 14,
			}}
		>
			<b style={{ lineHeight: "56px" }}>Field notes</b>
			<span style={{ lineHeight: "56px", opacity: 0.65, marginLeft: "auto" }}>Archive</span>
			<span style={{ lineHeight: "56px", opacity: 0.65 }}>About</span>
			<PullCordLamp on={!dark} onChange={(on) => setDark(!on)} label="Light theme" size={40} />
		</div>
	);
}

const colours = [
	{ label: "Warm", color: "#ffcf7a" },
	{ label: "Daylight", color: "#bfe6ff" },
	{ label: "Neon pink", color: "#ff8fd0" },
];

export default function Demo() {
	return (
		<div style={{ display: "grid", gap: 40 }}>
			<ReadingCard />
			<Header />
			<div
				style={{
					display: "flex",
					justifyContent: "space-around",
					flexWrap: "wrap",
					gap: 24,
					padding: "0 12px 140px",
					borderRadius: 20,
					background: "#101215",
					color: "#c9ccd1",
					fontSize: 13,
					overflow: "hidden",
				}}
			>
				{colours.map((c, i) => (
					<div key={c.label} style={{ display: "grid", justifyItems: "center" }}>
						<PullCordLamp label={`${c.label} lamp`} lightColor={c.color} size={84} defaultOn={i !== 1} />
						<span style={{ position: "relative" }}>{c.label}</span>
					</div>
				))}
			</div>
		</div>
	);
}
