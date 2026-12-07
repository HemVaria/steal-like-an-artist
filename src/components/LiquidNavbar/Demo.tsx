import { LiquidNavbar, LiquidIcons, type LiquidNavItem } from "./LiquidNavbar";

export const meta = {
	name: "Liquid Navbar",
	blurb: "A pill of water: the active drop stretches to what you pick, splits on long jumps and ripples where you tap.",
	category: "Navigation",
};

const travel: LiquidNavItem[] = [
	{ label: "Home", icon: LiquidIcons.home, fx: "glow" },
	{ label: "Explore", icon: LiquidIcons.globe, fx: "spin" },
	{ label: "Flights", icon: LiquidIcons.plane, fx: "plane" },
	{ label: "Weather", icon: LiquidIcons.drop, fx: "drop" },
	{ label: "Profile", icon: LiquidIcons.user, fx: "wave" },
];

const stage = (background: string) =>
	({
		// No inline `display`: the showcase thumbnail hides later variations with display:none.
		textAlign: "center",
		padding: "84px 16px",
		borderRadius: 16,
		background,
		backgroundSize: "cover",
		backgroundPosition: "center 70%",
	}) as const;

export default function Demo() {
	return (
		<div style={{ display: "grid", gap: 32 }}>
			{/* Dark water over a photo: the glass refracts what's behind it. */}
			<div style={stage("linear-gradient(rgba(5,10,25,.25), rgba(5,10,25,.25)), url(/hero/cliff-poster.webp)")}>
				<LiquidNavbar
					tone="dark"
					defaultActive={1}
					items={[
						{ label: "Today", icon: LiquidIcons.home, fx: "glow" },
						{ label: "Rain radar", icon: LiquidIcons.drop, fx: "drop" },
						{ label: "Account", icon: LiquidIcons.user, fx: "wave" },
					]}
				/>
			</div>

			{/* Light water on a bright sky. */}
			<div style={stage("radial-gradient(120% 90% at 20% 0%, #ffffff, #dcebf5 45%, #b9d6ea)")}>
				<LiquidNavbar tone="light" items={travel} />
			</div>

			{/* Icons only, like a phone tab bar. */}
			<div style={stage("linear-gradient(160deg, #f4efe6, #e6dccb)")}>
				<LiquidNavbar tone="light" compact items={travel} defaultActive={2} />
			</div>
		</div>
	);
}
