import { useEffect, useState } from "react";
import { SplitFlap } from "./SplitFlap";

export const meta = {
	name: "Split Flap",
	blurb: "A mechanical departures board: every letter flips through the alphabet until it lands on the right one.",
	category: "Text effects",
};

const rows = [
	["09:41", "LISBON", ["ON TIME", "BOARDING", "GATE B12"]],
	["09:55", "OSLO", ["DELAYED", "ON TIME", "BOARDING"]],
	["10:20", "KYOTO", ["GATE A04", "BOARDING", "CLOSED"]],
	["10:35", "NAIROBI", ["ON TIME", "DELAYED", "GATE C09"]],
] as const;

const pad = (s: string, n: number) => s.padEnd(n, " ");

function Departures() {
	const [step, setStep] = useState(0);
	useEffect(() => {
		const id = window.setInterval(() => setStep((s) => s + 1), 4000);
		return () => clearInterval(id);
	}, []);
	const lines = rows.map(([t, d, st], i) => `${t} ${pad(d, 9)} ${pad(st[(step + i) % st.length], 8)}`);
	return <SplitFlap text={lines} length={24} size={34} stagger={30} />;
}

export default function Demo() {
	return (
		<div style={{ display: "grid", gap: 32 }}>
			<Departures />
			<SplitFlap
				length={14}
				size={64}
				cycle={{
					intervalMs: 4500,
					messages: [["LESS BORING", "INTERNET"], ["IT WORKS ON", "MY MACHINE"], ["SHIP IT", "ON FRIDAY"], ["STEAL LIKE", "AN ARTIST"]],
				}}
			/>
			<SplitFlap theme="light" size={48} length={15} stagger={60} cycle={{ intervalMs: 3500, messages: ["HELLO WORLD", "GOOD MORNING", "NOW BOARDING", "HAVE A NICE DAY"] }} />
		</div>
	);
}
