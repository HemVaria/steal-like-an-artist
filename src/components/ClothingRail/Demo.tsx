import type { CSSProperties } from "react";
import { ClothingRail, type RailGarment } from "./ClothingRail";

export const meta = {
	name: "Clothing Rail",
	blurb: "A rail of hanging clothes: brush past them, slide a hanger, lift a piece off to spin it round.",
	category: "Galleries",
};

const season: RailGarment[] = [
	{ id: "tee-smirk", name: "Graphic tee · Smirk", kind: "tee", color: "#1F2125", tag: "$54", description: "Washed black tee with a face that knows exactly what you did. Flip it round to see the back.", details: ["240 gsm", "Regular fit", "Photo print"], printImage: "/rail/smirk.webp", print: "I SAW WHAT YOU DID", backPrint: "AND I'M\nNOT TELLING" },
	{ id: "tee-blush", name: "Graphic tee · Blush", kind: "tee", color: "#F6DCE3", tag: "$50", description: "Soft pink tee with a cat in a cap and glasses who is ready to rock.", details: ["240 gsm", "Relaxed fit", "Photo print"], printImage: "/rail/cat.webp", backPrint: "ROCK ON" },
	{ id: "tee-bone", name: "Heavyweight tee · Bone", kind: "tee", color: "#EFEBE2", tag: "$48", description: "240 gsm organic cotton with the oldest excuse in the book across the chest.", details: ["240 gsm", "Regular fit", "Screen print"], print: "IT WORKS ON\nMY MACHINE", backPrint: "SHIP IT\nFRIDAY" },
	{ id: "tee-ink", name: "Graphic tee · Ink", kind: "tee", color: "#16181B", tag: "$52", description: "Washed black tee, screen printed front and back.", details: ["240 gsm", "Regular fit", "Screen print"], print: "git push\n--force", backPrint: "SORRY\nTEAM" },
	{ id: "shirt-sky", name: "Oxford shirt · Sky", kind: "shirt", color: "#A3D3EB", trim: "#F4F1EA", tag: "$74", description: "Pale blue oxford with a button-down collar and two chest pockets.", details: ["Oxford cotton", "Button-down", "Two pockets"] },
	{ id: "knit-olive", name: "Lambswool crew · Olive", kind: "knit", color: "#758151", tag: "$96", description: "Chunky olive knit with ribbed cuffs and hem.", details: ["Lambswool", "Ribbed trims", "Relaxed"] },
	{ id: "hoodie-heather", name: "Fleece hoodie · Heather", kind: "hoodie", color: "#A0A5AB", trim: "#ECECEC", tag: "$88", description: "Brushed-back fleece with a kangaroo pocket and flat cords.", details: ["400 gsm fleece", "Kangaroo pocket", "Flat cords"], print: "404\nSLEEP NOT FOUND" },
	{ id: "knit-lilac", name: "Crewneck sweat · Lilac", kind: "knit", color: "#CCB2E0", tag: "$78", description: "Soft lilac crewneck that only gets better with washing.", details: ["400 gsm fleece", "Ribbed trims"], print: "// TODO:\ntouch grass" },
	{ id: "jacket-clay", name: "Chore jacket · Clay", kind: "jacket", color: "#B05139", trim: "#2B2118", tag: "$128", description: "Brick canvas work jacket with three patch pockets.", details: ["Cotton canvas", "Patch pockets", "Horn buttons"] },
	{ id: "coat-camel", name: "Overcoat · Camel", kind: "coat", color: "#C49A5E", trim: "#3A2A18", tag: "$240", description: "Knee-length wool overcoat with notch lapels.", details: ["Wool blend", "Notch lapel", "Fully lined"] },
];

const night: RailGarment[] = [
	{ id: "n-coat", name: "Long coat · Charcoal", kind: "coat", color: "#3B3F46", trim: "#111", tag: "M" },
	{ id: "n-jacket", name: "Work jacket · Moss", kind: "jacket", color: "#55603B", trim: "#1A1A14", tag: "L" },
	{ id: "n-hoodie", name: "Hoodie · Rust", kind: "hoodie", color: "#A4532B", trim: "#F1E7DC", tag: "M", print: "LESS\nBORING" },
	{ id: "n-shirt", name: "Overshirt · Cream", kind: "shirt", color: "#E9E0CE", trim: "#3A2A18", tag: "S" },
	{ id: "n-tee", name: "Tee · Cobalt", kind: "tee", color: "#2D4FA8", tag: "XL", print: "CTRL+Z\nMY LIFE" },
];

const cta = {
	padding: "10px 20px",
	border: 0,
	borderRadius: 999,
	background: "#0a0a0a",
	color: "#fff",
	font: "inherit",
	fontSize: 14,
	fontWeight: 500,
	cursor: "pointer",
};

export default function Demo() {
	return (
		<div style={{ display: "grid", gap: 32 }}>
			<ClothingRail
				items={season}
				autoplay
				eyebrow="New season · Ten pieces"
				heading="A clothing rail you can handle, right on the page."
				caption="Brush along the rail, slide a hanger, lift a piece to see the back."
				action={<button type="button" style={cta}>Shop the edit</button>}
				style={{ borderRadius: 16 }}
			/>

			{/* Matte hangers on a dark wall: re-themed with the --crail-* colours. */}
			<ClothingRail
				items={night}
				hanger="matte"
				heading="Night rail"
				caption="Hover or tab through the rail, press Enter to take one down."
				style={{ borderRadius: 16, "--crail-bg": "#121316", "--crail-fg": "#f2f2f0", "--crail-muted": "#9a9a98", "--crail-card": "#1d1f23", "--crail-ring": "#f2f2f0", "--crail-steel": "#6b7078" } as CSSProperties}
			/>
		</div>
	);
}
