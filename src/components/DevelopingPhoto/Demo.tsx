import type { CSSProperties } from "react";
import { DevelopingPhoto } from "./DevelopingPhoto";

export const meta = {
	name: "Developing Photo",
	blurb: "An instant photo that develops from a murky blank as you scroll to it. Grab it and give it a shake to hurry it along.",
	category: "Scroll effects",
	scroll: true,
};

const PHOTO = "/hero/cliff-poster.webp";
const ALT = "A person working at an old desktop computer on a grassy cliff edge, above a river of clouds";
const note: CSSProperties = { margin: 0, fontSize: 14, color: "#6b6b6b", textAlign: "center" };
const section: CSSProperties = { display: "grid", justifyItems: "center", gap: 20 };

export default function Demo() {
	return (
		<div style={{ display: "grid", gap: 120 }}>
			<section style={section}>
				<DevelopingPhoto src={PHOTO} alt={ALT} caption="the office, tuesday" tilt={-3} objectPosition="61% 62%" style={{ "--dph-w": "340px" } as CSSProperties} />
				<p style={note}>Scroll it into view. Grab it and shake to develop it faster.</p>
			</section>

			{/* A small scattered stack: same photo, three crops. */}
			<section style={{ ...section, gridTemplateColumns: "repeat(3, minmax(0, 220px))", justifyContent: "center", alignItems: "start", gap: 0 }}>
				<DevelopingPhoto src={PHOTO} alt="Clouds pouring down a valley like a waterfall" caption="the cloud falls" tilt={-8} objectPosition="0% 50%" style={{ "--dph-w": "220px", marginTop: 40 } as CSSProperties} />
				<DevelopingPhoto src={PHOTO} alt="A desk with an old computer on a rocky ledge" caption="wifi was fine" tilt={4} objectPosition="55% 50%" style={{ "--dph-w": "220px", margin: "0 -14%", zIndex: 1 } as CSSProperties} />
				<DevelopingPhoto src={PHOTO} alt="Green ridges and a lone desk above a sea of clouds" caption="day 3, no signal" tilt={-2} objectPosition="100% 50%" style={{ "--dph-w": "220px", marginTop: 64 } as CSSProperties} />
			</section>

			<section style={section}>
				<DevelopingPhoto src={PHOTO} alt={ALT} caption="shake me" trigger="shake" tilt={2} objectPosition="45% 55%" />
				<p style={note}>This one only develops when you shake it (or focus it and press Enter).</p>
			</section>
		</div>
	);
}
