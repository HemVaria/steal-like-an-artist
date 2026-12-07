import * as React from "react";
import { type GarmentKind, KINDS, PRINT_Y, SIDE, VB_H, VB_W, artFor, inkFor, mix, sideShapes, silhouetteMask, silhouettePaths } from "./art";
import "./ClothingRail.css";

export type { GarmentKind };

export interface RailGarment {
	id: string;
	/** Accessible name, caption and detail title. */
	name: string;
	description?: string;
	/** Built-in drawing, used when no image is supplied. */
	kind?: GarmentKind;
	/** Fabric colour of the drawing (a CSS colour, not a var()). */
	color?: string;
	/** Trim colour for ribs, cords and buttons. */
	trim?: string;
	/** Front photo: a transparent cut-out on a 200 × 310 portrait canvas. Front, back and side photos must share canvas and scale. */
	image?: string;
	/** Back photo; the front photo is reused when omitted. */
	backImage?: string;
	/** Side-on photo shown while the piece rests on the rail. */
	sideImage?: string;
	/** Short hang-tag text such as a price or a size. */
	tag?: string;
	/** Short facts listed in the detail view. */
	details?: string[];
	/** Text printed on the chest of a drawn piece; "\n" breaks lines. Shading and folds sit on top, like real ink. */
	print?: string;
	/** Text printed across the back. */
	backPrint?: string;
	/** Print colour; defaults to dark or light ink by fabric brightness. */
	ink?: string;
	/** Square picture printed on the chest of a drawn piece (use a transparent background for cut-outs). With `print`, the text becomes a small meme caption on the picture. */
	printImage?: string;
}

export interface ClothingRailLabels {
	front: string;
	back: string;
	close: string;
	show: string;
}

export interface ClothingRailProps extends Omit<React.ComponentProps<"section">, "children"> {
	items: RailGarment[];
	eyebrow?: string;
	heading?: string;
	/** Shown under the rail while nothing is turned to the front. */
	caption?: string;
	/** Call to action rendered under the caption. */
	action?: React.ReactNode;
	/** Turns the pieces to the front one by one until the visitor interacts. */
	autoplay?: boolean;
	/** Milliseconds each piece faces the front during autoplay. */
	interval?: number;
	/** Drawn hanger. Use "none" when your photos already include a hanger. */
	hanger?: "wood" | "matte" | "none";
	labels?: ClothingRailLabels;
	onOpenChange?: (index: number | null) => void;
}

type Hanging = "wood" | "matte" | "none";

const ASPECT = VB_W / VB_H;
const HOOK_TOP = 4;
const RAIL_R = 4.6;
const REST = -70;
const PERSPECTIVE = 1100;
const GAP = 0.035;
const MAX_H = 400;
const MIN_WIDE_H = 200;
const CAROUSEL_H = 340;
const FALLBACK_COLOR = "#8a8f98";
const DEFAULT_LABELS: ClothingRailLabels = { front: "Front", back: "Back", close: "Close", show: "Show" };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function lambert(angle: number) {
	const r = (angle * Math.PI) / 180;
	const diffuse = Math.max(0, Math.sin(r) * 0.42 + Math.cos(r) * 0.91);
	return 0.66 + 0.34 * diffuse;
}

function Defs({ uid }: { uid: string }) {
	return (
		<svg aria-hidden="true" width="0" height="0" className="crail-defs" focusable="false">
			<defs>
				{KINDS.map((kind) =>
					(["front", "back"] as const).map((side) => (
						<clipPath key={`${kind}-${side}`} id={`${uid}-clip-${kind}-${side}`}>
							{silhouettePaths(artFor(kind, side)).map((d) => <path key={d} d={d} />)}
						</clipPath>
					)),
				)}
				<linearGradient id={`${uid}-volume`} x1="0" x2="1" y1="0" y2="0">
					<stop offset="0" stopColor="black" stopOpacity="0.34" />
					<stop offset="0.16" stopColor="black" stopOpacity="0.1" />
					<stop offset="0.42" stopColor="white" stopOpacity="0.07" />
					<stop offset="0.58" stopColor="white" stopOpacity="0.04" />
					<stop offset="0.84" stopColor="black" stopOpacity="0.12" />
					<stop offset="1" stopColor="black" stopOpacity="0.38" />
				</linearGradient>
				<linearGradient id={`${uid}-drape`} x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="white" stopOpacity="0.16" />
					<stop offset="0.22" stopColor="white" stopOpacity="0" />
					<stop offset="0.75" stopColor="black" stopOpacity="0.04" />
					<stop offset="1" stopColor="black" stopOpacity="0.2" />
				</linearGradient>
				<linearGradient id={`${uid}-sidevol`} gradientUnits="userSpaceOnUse" x1="80" x2="120" y1="0" y2="0">
					<stop offset="0" stopColor="white" stopOpacity="0.14" />
					<stop offset="0.28" stopColor="white" stopOpacity="0.04" />
					<stop offset="0.7" stopColor="black" stopOpacity="0.08" />
					<stop offset="0.95" stopColor="black" stopOpacity="0.3" />
					<stop offset="1" stopColor="black" stopOpacity="0.18" />
				</linearGradient>
				<filter id={`${uid}-cloth`} x="-12%" y="-4%" width="124%" height="108%">
					<feTurbulence type="fractalNoise" baseFrequency="0.016 0.028" numOctaves="2" seed="3" result="n" />
					<feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
				</filter>
				{KINDS.map((kind) => (
					<React.Fragment key={`side-${kind}`}>
						<clipPath id={`${uid}-sb-${kind}`}><path d={sideShapes(kind).body} /></clipPath>
						<clipPath id={`${uid}-ss-${kind}`}><path d={sideShapes(kind).sleeve} /></clipPath>
					</React.Fragment>
				))}
				<linearGradient id={`${uid}-wood`} x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="#c9967a" />
					<stop offset="0.45" stopColor="#7a3f22" />
					<stop offset="1" stopColor="#4a2414" />
				</linearGradient>
				<linearGradient id={`${uid}-woodgrain`} gradientUnits="userSpaceOnUse" spreadMethod="repeat" x1="0" x2="11" y1="0" y2="0.6">
					<stop offset="0" stopColor="black" stopOpacity="0" />
					<stop offset="0.45" stopColor="black" stopOpacity="0.16" />
					<stop offset="0.6" stopColor="white" stopOpacity="0.08" />
					<stop offset="1" stopColor="black" stopOpacity="0" />
				</linearGradient>
				<linearGradient id={`${uid}-chrome`} gradientUnits="userSpaceOnUse" x1="98.5" x2="101.7" y1="0" y2="0">
					<stop offset="0" stopColor="#c4c4c4" />
					<stop offset="0.35" stopColor="white" />
					<stop offset="0.78" stopColor="#3e3e3e" />
					<stop offset="1" stopColor="#a6a6a6" />
				</linearGradient>
				<pattern id={`${uid}-rib`} width="2.6" height="8" patternUnits="userSpaceOnUse">
					<rect width="1.1" height="8" fill="black" fillOpacity="0.2" />
					<rect x="1.3" width="0.7" height="8" fill="white" fillOpacity="0.08" />
				</pattern>
				<pattern id={`${uid}-knit`} width="5" height="4" patternUnits="userSpaceOnUse">
					<path d="M0,0 L2.5,4 L5,0" fill="none" stroke="black" strokeOpacity="0.09" strokeWidth="0.7" />
				</pattern>
				<filter id={`${uid}-grain`} x="0" y="0" width="100%" height="100%">
					<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
					<feColorMatrix type="saturate" values="0" />
					<feComponentTransfer>
						<feFuncA type="table" tableValues="0 0.55" />
					</feComponentTransfer>
				</filter>
				{/* Soft-edged print: the photo fades into the fabric instead of ending in a hard square. */}
				<radialGradient id={`${uid}-fade`} cx="0.5" cy="0.45" r="0.55">
					<stop offset="0.55" stopColor="white" />
					<stop offset="1" stopColor="black" />
				</radialGradient>
				<mask id={`${uid}-fademask`} maskContentUnits="objectBoundingBox">
					<rect width="1" height="1" fill={`url(#${uid}-fade)`} />
				</mask>
				<filter id={`${uid}-soft`} x="-20%" y="-5%" width="140%" height="110%">
					<feGaussianBlur stdDeviation="2.4" />
				</filter>
			</defs>
		</svg>
	);
}

const HOOK = "M100,36 L100,-0.4 C100,-3.4 102.2,-4.2 103.9,-2.8 C104.9,-2 105.4,-1.2 105.6,-0.2";
const HOOK_HI = "M99.5,30 L99.5,-0.2 C99.5,-2.4 101,-3.2 102.4,-2.6";
const BAR = "M38,57 Q70,38 100,36 Q130,38 162,57";
const BAR_HI = "M40,54.5 Q71,35.5 100,33.5 Q129,35.5 160,54.5";

function Hook({ uid }: { uid: string }) {
	return (
		<>
			<path d={HOOK} fill="none" stroke="black" strokeOpacity="0.28" strokeWidth="3.4" strokeLinecap="round" transform="translate(0.9 1.1)" />
			<path d={HOOK} fill="none" stroke={`url(#${uid}-chrome)`} strokeWidth="2.6" strokeLinecap="round" />
			<path d={HOOK_HI} fill="none" stroke="white" strokeOpacity="0.6" strokeWidth="0.6" strokeLinecap="round" />
			<ellipse cx="105.9" cy="0.6" rx="1.9" ry="0.9" fill="black" fillOpacity="0.4" />
			<rect x="96" y="27" width="8" height="9" rx="2" fill={`url(#${uid}-chrome)`} />
			<rect x="97.2" y="28.2" width="2" height="6.6" rx="1" fill="white" fillOpacity="0.5" />
		</>
	);
}

function Layer({ matte, children }: { matte?: boolean; children: React.ReactNode }) {
	return (
		<svg aria-hidden="true" viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="xMidYMin meet" className="crail-layer" data-matte={matte || undefined}>
			{children}
		</svg>
	);
}

function Hanger({ uid, side, kind, material }: { uid: string; side: "front" | "back"; kind: GarmentKind | null; material: Hanging }) {
	const art = kind ? artFor(kind, side) : null;
	const bar = material === "wood" ? `url(#${uid}-wood)` : "currentColor";
	return (
		<Layer matte={material === "matte"}>
			{/* style, not the fill attribute: presentation attributes don't resolve var(). */}
			{art?.hood && <path d={art.hood} style={{ fill: "var(--crail-garment)" }} />}
			{art?.hood && <path d={art.hood} fill="black" fillOpacity="0.22" />}
			{art?.under && <path d={art.under} style={{ fill: "var(--crail-under)" }} />}
			{material !== "none" && (
				<>
					<path d={BAR} fill="none" stroke="black" strokeOpacity="0.25" strokeWidth="9.5" strokeLinecap="round" transform="translate(0.6 1.6)" />
					<path d={BAR} fill="none" stroke={bar} strokeWidth="8.5" strokeLinecap="round" />
					{material === "wood" && <path d={BAR} fill="none" stroke={`url(#${uid}-woodgrain)`} strokeWidth="8.5" strokeLinecap="round" />}
					<path d={BAR_HI} fill="none" stroke="white" strokeOpacity={material === "wood" ? 0.3 : 0.14} strokeWidth="1.1" strokeLinecap="round" />
					<Hook uid={uid} />
				</>
			)}
		</Layer>
	);
}

function SideHanger({ uid, material }: { uid: string; material: Hanging }) {
	if (material === "none") return null;
	const bar = material === "wood" ? `url(#${uid}-wood)` : "currentColor";
	return (
		<Layer matte={material === "matte"}>
			<path d="M97.8,35 L102.2,35 L104.5,50 L95.5,50 Z" fill={bar} />
			<path d="M98.6,36 L100,36 L100,49 L97.3,49 Z" fill="white" fillOpacity="0.22" />
			<Hook uid={uid} />
		</Layer>
	);
}

function Print({ text, kind, side, ink, y }: { text: string; kind: GarmentKind; side: "front" | "back"; ink: string; y?: number }) {
	const lines = text.split("\n");
	const size = side === "back" ? 13 : 11;
	return (
		<text x="100" y={y ?? PRINT_Y[side][kind]} fill={ink} fillOpacity="0.92" fontSize={size} fontWeight="800" textAnchor="middle" letterSpacing="-0.2" style={{ fontFamily: "inherit" }}>
			{lines.map((line, i) => {
				// shortcut: width is estimated (0.62em per glyph), squeezed only past 76 units; long lines get narrow, not wrapped.
				const tooWide = line.length * size * 0.62 > 76;
				return (
					<tspan key={i} x="100" dy={i ? size * 1.15 : 0} textLength={tooWide ? 76 : undefined} lengthAdjust="spacingAndGlyphs">
						{line}
					</tspan>
				);
			})}
		</text>
	);
}

const PICTURE = 74;

function Fabric({ uid, kind, side, color, trim, print, ink, picture }: { uid: string; kind: GarmentKind; side: "front" | "back"; color: string; trim: string; print?: string; ink?: string; picture?: string }) {
	const art = artFor(kind, side);
	const picY = PRINT_Y[side][kind] - 30;
	const knitted = kind === "knit";
	return (
		<Layer>
			<path d={art.body} fill={color} />
			{art.sleeves.map((d) => <path key={d} d={d} fill={color} />)}
			<g clipPath={`url(#${uid}-clip-${kind}-${side})`}>
				{knitted && <rect width={VB_W} height={VB_H} fill={`url(#${uid}-knit)`} />}
				{art.panels.map((panel) => <path key={panel.d} d={panel.d} fill={mix(color, panel.t)} />)}
				{art.ribs.map((d) => <path key={d} d={d} fill={trim} />)}
				{art.ribs.map((d) => <path key={`${d}-rib`} d={d} fill={`url(#${uid}-rib)`} />)}
				{picture && (
					<image href={picture} x={100 - PICTURE / 2} y={picY} width={PICTURE} height={PICTURE} preserveAspectRatio="xMidYMid slice" opacity="0.92" mask={`url(#${uid}-fademask)`} />
				)}
				{picture && print ? (
					// Meme caption on the picture: white heavy caps with a dark outline stay readable over any part of a photo.
					<text x="100" y={picY + PICTURE * 0.84} fill="white" stroke="black" strokeWidth="1.3" strokeLinejoin="round" paintOrder="stroke" fontSize="6.5" textAnchor="middle" letterSpacing="0.3" style={{ fontFamily: 'Impact, "Anton", "Arial Black", sans-serif', textTransform: "uppercase" }}>
						{print}
					</text>
				) : (
					print && <Print text={print} kind={kind} side={side} ink={ink ?? inkFor(color)} />
				)}
				<g filter={`url(#${uid}-soft)`} fill="none" strokeLinecap="round">
					{art.folds.map((d) => <path key={d} d={d} stroke="black" strokeOpacity="0.22" strokeWidth="4" />)}
					{art.folds.map((d) => <path key={`${d}-hi`} d={d} stroke="white" strokeOpacity="0.1" strokeWidth="2" transform="translate(2.2 0)" />)}
					{art.sleeves.map((d) => <path key={`${d}-edge`} d={d} stroke="black" strokeOpacity="0.2" strokeWidth="3" />)}
				</g>
				<rect width={VB_W} height={VB_H} fill={`url(#${uid}-volume)`} />
				<rect width={VB_W} height={VB_H} fill={`url(#${uid}-drape)`} />
				<rect width={VB_W} height={VB_H} filter={`url(#${uid}-grain)`} opacity="0.16" style={{ mixBlendMode: "multiply" }} />
			</g>
			<g fill="none" strokeLinecap="round" strokeLinejoin="round">
				{art.seams.map((d) => <path key={d} d={d} stroke="black" strokeOpacity="0.22" strokeWidth="0.8" />)}
				{art.stitches.map((d) => <path key={d} d={d} stroke={mix(color, 0.35)} strokeOpacity="0.5" strokeWidth="0.6" strokeDasharray="1.6 1.4" />)}
				{art.cords?.map((d) => <path key={d} d={d} stroke={trim} strokeWidth="1.8" />)}
			</g>
			{art.cords?.map((d) => {
				const end = d.trim().split(" ").at(-1)?.split(",").map(Number) ?? [0, 0];
				return <rect key={`${d}-tip`} x={(end[0] ?? 0) - 1.4} y={(end[1] ?? 0) - 1} width="2.8" height="6" rx="1" fill={mix(trim, -0.3)} />;
			})}
			{art.buttons?.map(([x = 0, y = 0]) => (
				<g key={`${x}-${y}`}>
					<circle cx={x} cy={y} r="2.6" fill={mix(trim, -0.15)} />
					<circle cx={x - 0.6} cy={y - 0.7} r="0.9" fill="white" fillOpacity="0.45" />
				</g>
			))}
		</Layer>
	);
}

function SideArt({ uid, kind, color, trim }: { uid: string; kind: GarmentKind; color: string; trim: string }) {
	const { body, sleeve, hood, cuff } = sideShapes(kind);
	const knitted = kind === "knit";
	const soft = `url(#${uid}-soft)`;
	const hem = SIDE[kind].hem;
	const finish = (
		<>
			<rect width={VB_W} height={VB_H} fill={`url(#${uid}-sidevol)`} />
			<rect width={VB_W} height={VB_H} fill={`url(#${uid}-drape)`} />
			<rect width={VB_W} height={VB_H} filter={`url(#${uid}-grain)`} opacity="0.16" style={{ mixBlendMode: "multiply" }} />
		</>
	);
	return (
		<Layer>
			<g filter={`url(#${uid}-cloth)`}>
				{hood && <path d={hood} fill={mix(color, -0.14)} />}
				{hood && <path d={hood} fill="none" stroke="black" strokeOpacity="0.2" strokeWidth="1.2" />}
				<path d={body} fill={color} />
				<g clipPath={`url(#${uid}-sb-${kind})`}>
					{knitted && <rect width={VB_W} height={VB_H} fill={`url(#${uid}-knit)`} />}
					<g filter={soft} fill="none" strokeLinecap="round">
						<path d={`M90,${cuff + 10} C87,150 92,190 88,${hem - 4}`} stroke="black" strokeOpacity="0.24" strokeWidth="2.6" />
						<path d={`M92,${cuff + 10} C89,150 94,190 90,${hem - 4}`} stroke="white" strokeOpacity="0.14" strokeWidth="1.2" />
						<path d={`M106,${cuff + 6} C109,140 104,186 108,${hem - 2}`} stroke="black" strokeOpacity="0.17" strokeWidth="2.2" />
						<path d={`M107.6,${cuff + 6} C110.6,140 105.6,186 109.6,${hem - 2}`} stroke="white" strokeOpacity="0.1" strokeWidth="1" />
						<path d={`M99,${cuff + 30} C97,170 101,205 98,${hem - 2}`} stroke="black" strokeOpacity="0.1" strokeWidth="2" />
						<path d={`M112,${cuff + 40} C113,170 111,200 113,${hem - 10}`} stroke="black" strokeOpacity="0.12" strokeWidth="1.6" />
						<path d={`M84,${cuff + 50} C86,160 85,200 86,${hem - 6}`} stroke="white" strokeOpacity="0.2" strokeWidth="1.4" />
						<path d={`M80,${cuff + 6} C90,${cuff + 12} 110,${cuff + 12} 120,${cuff + 7}`} stroke="black" strokeOpacity="0.4" strokeWidth="6" />
						<path d={`M84,${hem + 1} C92,${hem + 6} 108,${hem + 6} 116,${hem + 1}`} stroke="black" strokeOpacity="0.32" strokeWidth="6" />
					</g>
					{finish}
				</g>
				<path d={sleeve} fill={color} />
				<g clipPath={`url(#${uid}-ss-${kind})`}>
					{knitted && <rect width={VB_W} height={VB_H} fill={`url(#${uid}-knit)`} />}
					<g filter={soft} fill="none" strokeLinecap="round">
						<path d={`M91,62 C88,78 90,${cuff - 14} 91,${cuff}`} stroke="black" strokeOpacity="0.16" strokeWidth="2.6" />
						<path d={`M92.6,62 C89.6,78 91.6,${cuff - 14} 92.6,${cuff}`} stroke="white" strokeOpacity="0.12" strokeWidth="1.1" />
						<path d={`M109,58 C112,76 110,${cuff - 14} 109,${cuff}`} stroke="black" strokeOpacity="0.2" strokeWidth="2.6" />
						<path d={`M86,72 C94,80 104,86 115,${cuff - 10}`} stroke="black" strokeOpacity="0.1" strokeWidth="2.4" />
						<path d="M84,53 C92,49 108,49 116,53" stroke="black" strokeOpacity="0.24" strokeWidth="3.6" />
						<path d={`M81,${cuff - 2} C92,${cuff + 4} 108,${cuff + 5} 119,${cuff + 2}`} stroke="black" strokeOpacity="0.34" strokeWidth="3.2" />
						<path d={`M85,60 C84,80 85,${cuff - 20} 85,${cuff - 4}`} stroke="white" strokeOpacity="0.22" strokeWidth="1.4" />
						<ellipse cx="94" cy="47.5" rx="6" ry="2.4" fill="white" fillOpacity="0.22" stroke="none" />
					</g>
					{finish}
				</g>
				<path d={`M82,${cuff + 1} C92,${cuff + 6} 108,${cuff + 7} 118,${cuff + 4}`} fill="none" stroke={mix(color, 0.35)} strokeOpacity="0.45" strokeWidth="0.6" strokeDasharray="1.6 1.4" />
				<path d={`M86,${hem - 3} C92,${hem + 1} 109,${hem + 1} 115,${hem - 3}`} fill="none" stroke={mix(color, 0.35)} strokeOpacity="0.4" strokeWidth="0.6" strokeDasharray="1.6 1.4" />
			</g>
			<ellipse cx="100" cy="46" rx="10" ry="3.2" fill={trim} />
			<ellipse cx="100" cy="46" rx="10" ry="3.2" fill={`url(#${uid}-rib)`} />
			<ellipse cx="100" cy="46" rx="10" ry="3.2" fill="none" stroke="black" strokeOpacity="0.2" strokeWidth="0.6" />
		</Layer>
	);
}

function Photo({ src, alt, full }: { src: string; alt: string; full: boolean }) {
	return <img src={src} alt={alt} draggable={false} className="crail-photo" data-full={full || undefined} />;
}

const garmentVars = (color: string) => ({ "--crail-garment": color, "--crail-under": mix(color, -0.42) }) as React.CSSProperties;

type Sim = {
	x: number[]; vx: number[]; tx: number[];
	turn: number[]; vturn: number[]; tturn: number[];
	swing: number[]; vswing: number[];
	tag: number[]; vtag: number[];
	drag: number; grab: number; free: number; last: number; raf: number;
};

const emptySim = (): Sim => ({ x: [], vx: [], tx: [], turn: [], vturn: [], tturn: [], swing: [], vswing: [], tag: [], vtag: [], drag: -1, grab: 0, free: 0, last: 0, raf: 0 });

/** Width a piece takes on the rail: thin side-on at REST, full width facing front. */
function footprint(h: number, angle: number, sideW = 0.4) {
	const e = clamp(1 - angle / REST, 0, 1);
	const ease = e * e * (3 - 2 * e);
	return h * ASPECT * (sideW + (0.94 - sideW) * ease);
}

/**
 * A rail of hanging clothes. Pieces rest side-on and turn to face you on hover, focus or tap;
 * neighbours swing, a hanger can be dragged along the rail, and a click lifts the piece into a
 * detail view you can spin. Narrow screens get a swipe carousel instead.
 */
export function ClothingRail({
	items,
	eyebrow,
	heading,
	caption,
	action,
	autoplay = false,
	interval = 2600,
	hanger = "wood",
	labels = DEFAULT_LABELS,
	onOpenChange,
	className,
	...rest
}: ClothingRailProps) {
	const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
	const count = items.length;
	const stageRef = React.useRef<HTMLDivElement | null>(null);
	const slots = React.useRef<(HTMLButtonElement | null)[]>([]);
	const swings = React.useRef<(HTMLSpanElement | null)[]>([]);
	const turns = React.useRef<(HTMLSpanElement | null)[]>([]);
	const sides = React.useRef<(HTMLSpanElement | null)[]>([]);
	const drapes = React.useRef<(HTMLSpanElement | null)[]>([]);
	const shades = React.useRef<(HTMLSpanElement | null)[]>([]);
	const shadows = React.useRef<(HTMLSpanElement | null)[]>([]);
	const tags = React.useRef<(HTMLSpanElement | null)[]>([]);
	const sim = React.useRef(emptySim());
	const [size, setSize] = React.useState({ width: 0, h: 300, carousel: false });
	const [active, setActive] = React.useState<number | null>(null);
	const [focusIndex, setFocusIndex] = React.useState(0);
	const [openIndex, setOpenIndex] = React.useState<number | null>(null);
	const [reduced, setReduced] = React.useState(false);
	const [playing, setPlaying] = React.useState(autoplay);
	const [lifted, setLifted] = React.useState<number | null>(null);
	const returnFocus = React.useRef<number | null>(null);
	const pendingOpen = React.useRef(-1);
	const pointer = React.useRef({ id: -1, index: -1, x: 0, y: 0, moved: false, kind: "", swipe: 0, lastX: 0, lastT: 0, v: 0 });
	const sideWidths = React.useMemo(() => items.map((item) => (item.image ? (item.sideImage ? 0.3 : 0.4) : SIDE[item.kind ?? "tee"].width)), [items]);
	// The rAF loop and pointer handlers read the latest render through this ref.
	const live = React.useRef({ active: null as number | null, size, reduced, count, openIndex: null as number | null, carouselIndex: 0, sideWidths });
	live.current = { ...live.current, active, size, reduced, count, openIndex, sideWidths };

	const carouselIndex = size.carousel ? (active ?? live.current.carouselIndex) : null;

	React.useEffect(() => {
		const media = window.matchMedia("(prefers-reduced-motion: reduce)");
		const update = () => setReduced(media.matches);
		update();
		media.addEventListener("change", update);
		return () => media.removeEventListener("change", update);
	}, []);

	React.useEffect(() => setPlaying(autoplay), [autoplay]);

	React.useLayoutEffect(() => {
		const stage = stageRef.current;
		if (!stage) return;
		const measure = (width: number) => {
			const sideW = live.current.sideWidths.reduce((sum, w) => sum + w, 0) / Math.max(1, live.current.sideWidths.length);
			const restK = footprint(1, REST, sideW) + GAP;
			const activeK = footprint(1, 0, sideW) + GAP;
			const fit = (width - 24) / (count * restK + (activeK - restK));
			const carousel = fit < MIN_WIDE_H;
			const h = carousel ? Math.min(CAROUSEL_H, Math.max(220, width * 0.86)) : Math.min(MAX_H, fit);
			setSize((old) => (Math.abs(old.width - width) < 0.5 && old.carousel === carousel && Math.abs(old.h - h) < 0.5 ? old : { width, h: Math.round(h), carousel }));
		};
		measure(stage.clientWidth);
		const observer = new ResizeObserver((entries) => {
			const box = entries[0];
			if (box) measure(box.contentRect.width);
		});
		observer.observe(stage);
		return () => observer.disconnect();
	}, [count]);

	const targets = React.useCallback(
		(h: number, width: number, carousel: boolean, front: number | null) => {
			const feet = items.map((_, i) => footprint(h, i === front ? 0 : REST, sideWidths[i]) + h * GAP);
			if (carousel) {
				const centre = front ?? 0;
				const xs = feet.map(() => 0);
				xs[centre] = width / 2;
				for (let i = centre + 1; i < feet.length; i++) xs[i] = (xs[i - 1] ?? 0) + ((feet[i - 1] ?? 0) + (feet[i] ?? 0)) / 2;
				for (let i = centre - 1; i >= 0; i--) xs[i] = (xs[i + 1] ?? 0) - ((feet[i + 1] ?? 0) + (feet[i] ?? 0)) / 2;
				return xs;
			}
			const total = feet.reduce((sum, f) => sum + f, 0);
			let cursor = (width - total) / 2;
			return feet.map((f) => {
				const x = cursor + f / 2;
				cursor += f;
				return x;
			});
		},
		[items, sideWidths],
	);

	const paint = React.useCallback((i: number) => {
		const s = sim.current;
		const { h } = live.current.size;
		const w = h * ASPECT;
		const slot = slots.current[i];
		if (!slot) return;
		const angle = s.turn[i] ?? REST;
		const swing = s.swing[i] ?? 0;
		slot.style.transform = `translate3d(${((s.x[i] ?? 0) - w / 2).toFixed(2)}px,0,0)`;
		const sw = swings.current[i];
		if (sw) sw.style.transform = `rotate(${swing.toFixed(3)}deg)`;
		const e = clamp(1 - angle / REST, 0, 1);
		const tu = turns.current[i];
		const sd = sides.current[i];
		if (tu) {
			tu.style.transform = `perspective(${PERSPECTIVE}px) rotateY(${angle.toFixed(2)}deg)`;
			tu.style.opacity = sd ? clamp((e - 0.44) / 0.12, 0, 1).toFixed(3) : "1";
		}
		if (sd) {
			sd.style.opacity = clamp((0.56 - e) / 0.12, 0, 1).toFixed(3);
			sd.style.transform = `perspective(${PERSPECTIVE}px) rotateY(${(Math.min(1, e * 2) * -84).toFixed(2)}deg)`;
		}
		const lag = clamp(-(s.vswing[i] ?? 0) * 0.018, -5, 5);
		drapes.current[i]?.style.setProperty("--crail-drape", `${lag.toFixed(3)}deg`);
		shades.current[i]?.style.setProperty("--crail-shade", (1 - lambert(angle)).toFixed(3));
		const shadow = shadows.current[i];
		if (shadow) shadow.style.transform = `translate3d(${(w * 0.05).toFixed(1)}px, ${(h * 0.035).toFixed(1)}px, 0) scaleX(${Math.max(0.12, Math.abs(Math.cos((angle * Math.PI) / 180))).toFixed(3)})`;
		const tag = tags.current[i];
		if (tag) tag.style.transform = `rotate(${(-12 + (s.tag[i] ?? 0)).toFixed(2)}deg)`;
	}, []);

	const step = React.useCallback(
		(now: number) => {
			const s = sim.current;
			const n = live.current.count;
			const dt = s.last ? Math.min(0.034, (now - s.last) / 1000) : 1 / 60;
			s.last = now;
			const { h, width, carousel } = live.current.size;
			const sw = live.current.sideWidths;
			let busy = false;
			const sub = 2;
			const sdt = dt / sub;
			for (let k = 0; k < sub; k++) {
				for (let i = 0; i < n; i++) {
					const before = s.vx[i] ?? 0;
					if (i !== s.drag) {
						const restoring = now > s.free;
						const stiff = restoring ? 130 : 0;
						const damp = restoring ? 2 * Math.sqrt(130) * 0.86 : 3.2;
						const ax = -stiff * ((s.x[i] ?? 0) - (s.tx[i] ?? 0)) - damp * before;
						s.vx[i] = before + ax * sdt;
						s.x[i] = (s.x[i] ?? 0) + (s.vx[i] ?? 0) * sdt;
					}
					const accel = ((s.vx[i] ?? 0) - before) / sdt;
					const ta = -150 * ((s.turn[i] ?? 0) - (s.tturn[i] ?? 0)) - 2 * Math.sqrt(150) * 0.78 * (s.vturn[i] ?? 0);
					s.vturn[i] = (s.vturn[i] ?? 0) + ta * sdt;
					s.turn[i] = (s.turn[i] ?? 0) + (s.vturn[i] ?? 0) * sdt;
					const sa = -24 * (s.swing[i] ?? 0) - 2.1 * (s.vswing[i] ?? 0) - clamp(accel, -6000, 6000) * 0.0045;
					s.vswing[i] = (s.vswing[i] ?? 0) + sa * sdt;
					s.swing[i] = clamp((s.swing[i] ?? 0) + (s.vswing[i] ?? 0) * sdt, -12, 12);
					const tagA = -46 * ((s.tag[i] ?? 0) - (s.swing[i] ?? 0) * 0.6) - 3.4 * (s.vtag[i] ?? 0) - (s.vswing[i] ?? 0) * 0.9;
					s.vtag[i] = (s.vtag[i] ?? 0) + tagA * sdt;
					s.tag[i] = clamp((s.tag[i] ?? 0) + (s.vtag[i] ?? 0) * sdt, -30, 30);
				}
				// Neighbours can't overlap: push apart and share velocity on contact.
				for (let pass = 0; pass < 2; pass++) {
					for (let i = 0; i < n - 1; i++) {
						const a = s.x[i] ?? 0;
						const b = s.x[i + 1] ?? 0;
						const minGap = (footprint(h, s.turn[i] ?? REST, sw[i]) + footprint(h, s.turn[i + 1] ?? REST, sw[i + 1])) / 2 + h * 0.012;
						const overlap = minGap - (b - a);
						if (overlap <= 0) continue;
						if (i === s.drag) s.x[i + 1] = b + overlap;
						else if (i + 1 === s.drag) s.x[i] = a - overlap;
						else {
							s.x[i] = a - overlap / 2;
							s.x[i + 1] = b + overlap / 2;
						}
						const va = s.vx[i] ?? 0;
						const vb = s.vx[i + 1] ?? 0;
						if (va > vb) {
							const shared = (va + vb) / 2;
							if (i !== s.drag) s.vx[i] = shared;
							if (i + 1 !== s.drag) s.vx[i + 1] = shared;
						}
					}
				}
				if (!carousel && n > 0) {
					const edge = h * 0.06;
					const first = edge + footprint(h, s.turn[0] ?? REST, sw[0]) / 2;
					const last = width - edge - footprint(h, s.turn[n - 1] ?? REST, sw[n - 1]) / 2;
					if ((s.x[0] ?? 0) < first) {
						s.x[0] = first;
						s.vx[0] = Math.abs(s.vx[0] ?? 0) * 0.3;
					}
					if ((s.x[n - 1] ?? 0) > last) {
						s.x[n - 1] = last;
						s.vx[n - 1] = -Math.abs(s.vx[n - 1] ?? 0) * 0.3;
					}
				}
			}
			for (let i = 0; i < n; i++) {
				paint(i);
				if (
					Math.abs(s.vx[i] ?? 0) > 0.4 ||
					(now > s.free && Math.abs((s.x[i] ?? 0) - (s.tx[i] ?? 0)) > 0.25) ||
					Math.abs((s.turn[i] ?? 0) - (s.tturn[i] ?? 0)) > 0.05 ||
					Math.abs(s.vturn[i] ?? 0) > 0.05 ||
					Math.abs(s.swing[i] ?? 0) > 0.02 ||
					Math.abs(s.vswing[i] ?? 0) > 0.05 ||
					Math.abs(s.tag[i] ?? 0) > 0.05 ||
					Math.abs(s.vtag[i] ?? 0) > 0.08
				)
					busy = true;
			}
			if (s.drag >= 0 || now < s.free) busy = true;
			if (busy) s.raf = requestAnimationFrame(step);
			else {
				s.raf = 0;
				s.last = 0;
				for (let i = 0; i < n; i++) {
					if (now > s.free) s.x[i] = s.tx[i] ?? 0;
					s.swing[i] = 0;
					s.vswing[i] = 0;
					s.tag[i] = 0;
					s.vtag[i] = 0;
					paint(i);
				}
			}
		},
		[paint],
	);

	const kick = React.useCallback(() => {
		const s = sim.current;
		if (live.current.reduced) {
			for (let i = 0; i < live.current.count; i++) {
				s.x[i] = s.tx[i] ?? 0;
				s.turn[i] = s.tturn[i] ?? REST;
				s.vx[i] = 0;
				s.vturn[i] = 0;
				s.swing[i] = 0;
				s.vswing[i] = 0;
				paint(i);
			}
			return;
		}
		if (!s.raf) {
			s.last = 0;
			s.raf = requestAnimationFrame(step);
		}
	}, [paint, step]);

	const impulse = React.useCallback(
		(i: number, amount: number) => {
			const s = sim.current;
			if (live.current.reduced || i < 0 || i >= live.current.count) return;
			s.vswing[i] = (s.vswing[i] ?? 0) + amount;
			kick();
		},
		[kick],
	);

	React.useLayoutEffect(() => {
		if (!size.width) return;
		const s = sim.current;
		const front = size.carousel ? (active ?? live.current.carouselIndex) : active;
		const xs = targets(size.h, size.width, size.carousel, front);
		const fresh = s.x.length !== count;
		for (let i = 0; i < count; i++) {
			s.tx[i] = (xs[i] ?? 0) + (size.carousel ? pointer.current.swipe : 0);
			s.tturn[i] = i === front ? 0 : REST;
			if (fresh || reduced) {
				s.x[i] = s.tx[i] ?? 0;
				s.vx[i] = 0;
				s.turn[i] = s.tturn[i] ?? REST;
				s.vturn[i] = 0;
				s.swing[i] = s.swing[i] ?? 0;
				s.vswing[i] = s.vswing[i] ?? 0;
				s.tag[i] = 0;
				s.vtag[i] = 0;
			}
		}
		if (fresh) {
			s.x.length = count;
			for (let i = 0; i < count; i++) paint(i);
		}
		kick();
	}, [size, active, count, reduced, targets, paint, kick]);

	// A light brush along the rail when it first appears.
	const brushed = React.useRef(false);
	React.useEffect(() => {
		if (!size.width || brushed.current || reduced) return;
		brushed.current = true;
		const timers = items.map((_, i) => window.setTimeout(() => impulse(i, 46 - i * 2.5), 120 + i * 55));
		return () => timers.forEach((t) => window.clearTimeout(t));
	}, [size.width, reduced, items, impulse]);

	React.useEffect(
		() => () => {
			cancelAnimationFrame(sim.current.raf);
			sim.current.raf = 0;
		},
		[],
	);

	React.useLayoutEffect(() => {
		if (openIndex !== null || lifted !== null || returnFocus.current === null) return;
		const index = returnFocus.current;
		returnFocus.current = null;
		slots.current[index]?.focus({ preventScroll: true });
	}, [openIndex, lifted]);

	const choose = React.useCallback(
		(index: number | null) => {
			setActive((old) => {
				if (old === index) return old;
				if (index !== null) {
					impulse(index - 1, -30);
					impulse(index + 1, 30);
				}
				if (old !== null && old !== index) {
					impulse(old - 1, 14);
					impulse(old + 1, -14);
				}
				if (index !== null) live.current.carouselIndex = index;
				return index;
			});
		},
		[impulse],
	);

	const stop = React.useCallback(() => setPlaying(false), []);

	React.useEffect(() => {
		if (!playing || reduced || openIndex !== null || count === 0 || !size.width) return;
		let timer = window.setTimeout(function advance() {
			const current = live.current.active;
			choose(current === null ? 0 : (current + 1) % live.current.count);
			timer = window.setTimeout(advance, interval);
		}, active === null ? 1100 : interval);
		return () => window.clearTimeout(timer);
	}, [playing, reduced, openIndex, count, interval, size.width, choose, active]);

	const open = React.useCallback(
		(index: number) => {
			stop();
			setActive(index);
			setOpenIndex(index);
			onOpenChange?.(index);
		},
		[onOpenChange, stop],
	);

	const close = React.useCallback(() => {
		setOpenIndex(null);
		onOpenChange?.(null);
	}, [onOpenChange]);

	function nearest(clientX: number, clientY: number) {
		const stage = stageRef.current;
		if (!stage) return null;
		const box = stage.getBoundingClientRect();
		const x = clientX - box.left;
		const y = clientY - box.top;
		const { h } = live.current.size;
		if (y < 0 || y > h + 46) return null;
		const s = sim.current;
		let best: number | null = null;
		let distance = Infinity;
		for (let i = 0; i < live.current.count; i++) {
			const half = footprint(h, s.turn[i] ?? REST, live.current.sideWidths[i]) / 2 + 4;
			const d = Math.abs(x - (s.x[i] ?? 0));
			if (d < half && d < distance) {
				best = i;
				distance = d;
			}
		}
		return best;
	}

	const onPointerMove = (event: React.PointerEvent) => {
		const p = pointer.current;
		const s = sim.current;
		const stage = stageRef.current;
		if (p.id === event.pointerId && stage) {
			const dx = event.clientX - p.x;
			const now = performance.now();
			if (!p.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(event.clientY - p.y)) {
				p.moved = true;
				stop();
				if (stage.isConnected) stage.setPointerCapture(event.pointerId);
				if (!live.current.size.carousel && p.index >= 0) {
					s.drag = p.index;
					s.grab = event.clientX - stage.getBoundingClientRect().left - (s.x[p.index] ?? 0);
				}
			}
			if (p.moved) {
				const v = (event.clientX - p.lastX) / Math.max(1, now - p.lastT);
				p.v = p.v * 0.6 + v * 0.4;
				p.lastX = event.clientX;
				p.lastT = now;
				if (s.drag >= 0) {
					s.vx[s.drag] = p.v * 1000;
					s.x[s.drag] = event.clientX - stage.getBoundingClientRect().left - s.grab;
					s.free = now + 900;
					kick();
				} else if (live.current.size.carousel) {
					p.swipe = dx;
					const xs = targets(live.current.size.h, live.current.size.width, true, live.current.active ?? live.current.carouselIndex);
					for (let i = 0; i < live.current.count; i++) s.tx[i] = (xs[i] ?? 0) + dx;
					kick();
				}
			}
			return;
		}
		if (event.pointerType !== "mouse" || live.current.size.carousel || live.current.openIndex !== null) return;
		const hit = nearest(event.clientX, event.clientY);
		const current = live.current.active;
		if (current !== null && hit !== current) {
			// Keep the front piece while the cursor is still over its (wider) front face.
			const box = stage?.getBoundingClientRect();
			const keep = box ? Math.abs(event.clientX - box.left - (s.x[current] ?? 0)) < footprint(live.current.size.h, 0) / 2 + 14 : false;
			if (keep && (hit === null || Math.abs(event.clientY - (box?.top ?? 0)) < live.current.size.h + 40)) return;
		}
		if (hit !== null) {
			stop();
			choose(hit);
		}
	};

	const onPointerDown = (event: React.PointerEvent) => {
		if (event.button !== 0) return;
		const hit = nearest(event.clientX, event.clientY);
		const now = performance.now();
		pendingOpen.current = -1;
		pointer.current = { id: event.pointerId, index: hit ?? -1, x: event.clientX, y: event.clientY, moved: false, kind: event.pointerType, swipe: 0, lastX: event.clientX, lastT: now, v: 0 };
	};

	const finishPointer = (event: React.PointerEvent, cancelled: boolean) => {
		const p = pointer.current;
		if (p.id !== event.pointerId) return;
		const s = sim.current;
		const stage = stageRef.current;
		if (stage?.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
		pointer.current = { ...p, id: -1 };
		if (s.drag >= 0) {
			s.drag = -1;
			s.free = performance.now() + 700;
			kick();
			return;
		}
		if (p.moved && live.current.size.carousel) {
			const dx = event.clientX - p.x;
			const current = live.current.active ?? live.current.carouselIndex;
			// A flick counts as a swipe even when it travels less than 40px.
			const dir = Math.abs(dx) > 40 || Math.abs(p.v) > 0.45 ? (dx < 0 ? 1 : -1) : 0;
			pointer.current.swipe = 0;
			choose(clamp(current + dir, 0, live.current.count - 1));
			for (let i = 0; i < live.current.count; i++) impulse(i, clamp(-p.v * 22, -30, 30));
			return;
		}
		if (cancelled || p.moved || p.index < 0) return;
		stop();
		// Touch: first tap turns the piece to the front, second tap opens it.
		if (p.kind !== "mouse" && live.current.active !== p.index) choose(p.index);
		else pendingOpen.current = p.index;
	};

	const onKeyDown = (event: React.KeyboardEvent) => {
		if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
		event.preventDefault();
		stop();
		const from = active ?? focusIndex;
		const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : clamp(from + (event.key === "ArrowRight" ? 1 : -1), 0, count - 1);
		setFocusIndex(next);
		choose(next);
		slots.current[next]?.focus({ preventScroll: true });
	};

	const current = active === null ? null : items[active];
	const h = size.h;
	const boxW = h * ASPECT;
	const railY = Math.round(h * 0.07) + 10;
	const railR = Math.max(3, Math.round((RAIL_R / VB_H) * h * 10) / 10);
	const bottom = count ? Math.max(...items.map((item) => (item.image ? VB_H : SIDE[item.kind ?? "tee"].hem + 8))) / VB_H : 1;

	return (
		<section
			{...rest}
			data-mode={size.carousel ? "carousel" : "rail"}
			aria-roledescription="clothing rail"
			className={`crail ${className ?? ""}`}
		>
			<Defs uid={uid} />
			<div aria-hidden="true" className="crail-wash" />
			{(eyebrow || heading) && (
				<header className="crail-head">
					{eyebrow && <p className="crail-eyebrow">{eyebrow}</p>}
					{heading && <h2 className="crail-heading">{heading}</h2>}
				</header>
			)}

			<div
				ref={stageRef}
				role="group"
				aria-label={heading ?? "Clothing rail"}
				className="crail-stage"
				style={{ height: Math.round(railY + h * bottom + h * 0.05 + 12) }}
				onPointerMove={onPointerMove}
				onPointerDown={onPointerDown}
				onPointerUp={(event) => finishPointer(event, false)}
				onPointerCancel={(event) => finishPointer(event, true)}
				onPointerLeave={(event) => {
					if (event.pointerType === "mouse" && pointer.current.id < 0 && !size.carousel && !document.activeElement?.matches("[data-garment]:focus-visible")) choose(null);
				}}
				onKeyDown={onKeyDown}
			>
				<div aria-hidden="true" className="crail-rail" style={{ top: railY - railR, height: railR * 2 }}>
					<div className="crail-rail-shadow" style={{ top: railR * 2 + 1 }} />
					<div className="crail-rail-bar" />
					<div className="crail-rail-brush" />
					<div className="crail-bracket" style={{ left: 6 }}><span /><span /></div>
					<div className="crail-bracket" style={{ right: 6 }}><span /><span /></div>
				</div>

				{items.map((item, i) => {
					const kind = item.kind ?? "tee";
					const color = item.color ?? FALLBACK_COLOR;
					const trim = item.trim ?? mix(color, -0.12);
					const turned = active === i;
					const mask = item.image ? `url("${item.image}")` : silhouetteMask(kind, "front");
					const box = item.image && hanger !== "none" ? "crail-photobox" : "crail-fill";
					return (
						<button
							key={item.id}
							ref={(node) => {
								slots.current[i] = node;
							}}
							type="button"
							data-garment={i}
							tabIndex={i === (active ?? focusIndex) ? 0 : -1}
							aria-label={item.name}
							aria-describedby={`${uid}-caption`}
							aria-pressed={turned}
							className="crail-piece"
							style={{
								top: railY - (HOOK_TOP / VB_H) * h,
								width: boxW,
								height: h,
								zIndex: turned ? 30 : 10 + i,
								visibility: lifted === i ? "hidden" : undefined,
								transform: `translate3d(${((sim.current.x[i] ?? 0) - boxW / 2).toFixed(2)}px,0,0)`,
							}}
							onFocus={() => {
								setFocusIndex(i);
								if (pointer.current.id < 0) {
									stop();
									choose(i);
								}
							}}
							onClick={(event) => {
								const pending = pendingOpen.current;
								pendingOpen.current = -1;
								if (event.detail === 0 || pending === i) open(i);
							}}
						>
							<span ref={(node) => { swings.current[i] = node; }} className="crail-fill" style={{ transformOrigin: `50% ${(HOOK_TOP / VB_H) * 100}%` }}>
								<span aria-hidden="true" className="crail-fill crail-noevents" style={{ filter: `blur(${Math.max(3, h * 0.022).toFixed(1)}px)` }}>
									<span ref={(node) => { shadows.current[i] = node; }} className={`crail-shadow ${box}`} style={{ WebkitMask: `${mask} top center / contain no-repeat`, mask: `${mask} top center / contain no-repeat` }} />
								</span>
								{(item.sideImage || !item.image) && (
									<span ref={(node) => { sides.current[i] = node; }} className="crail-fill" style={{ transform: `perspective(${PERSPECTIVE}px) rotateY(0deg)` }}>
										<SideHanger uid={uid} material={hanger} />
										{item.sideImage ? <Photo src={item.sideImage} alt="" full={hanger === "none"} /> : <SideArt uid={uid} kind={kind} color={color} trim={trim} />}
									</span>
								)}
								<span
									ref={(node) => { turns.current[i] = node; }}
									className="crail-fill crail-3d"
									style={{ transform: `perspective(${PERSPECTIVE}px) rotateY(${REST}deg)`, opacity: item.image && !item.sideImage ? 1 : 0 }}
								>
									{(["front", "back"] as const).map((side) => {
										const src = (side === "back" ? item.backImage : undefined) ?? item.image;
										const faceMask = src ? `url("${src}")` : silhouetteMask(kind, side);
										return (
											<span key={side} className="crail-fill crail-face" data-back={side === "back" || undefined} style={garmentVars(color)}>
												<Hanger uid={uid} side={side} kind={item.image ? null : kind} material={hanger} />
												<span ref={side === "front" ? (node) => { drapes.current[i] = node; } : undefined} className="crail-fill crail-drape" data-back={side === "back" || undefined}>
													{src ? <Photo src={src} alt="" full={hanger === "none"} /> : <Fabric uid={uid} kind={kind} side={side} color={color} trim={trim} print={side === "back" ? item.backPrint : item.print} ink={item.ink} picture={side === "front" ? item.printImage : undefined} />}
													<span
														ref={side === "front" ? (node) => { shades.current[i] = node; } : undefined}
														className={`crail-shade ${box}`}
														style={{ WebkitMask: `${faceMask} top center / contain no-repeat`, mask: `${faceMask} top center / contain no-repeat` }}
													/>
												</span>
											</span>
										);
									})}
								</span>
								{item.tag && (
									<span ref={(node) => { tags.current[i] = node; }} aria-hidden="true" className="crail-tag" style={{ top: (32 / VB_H) * h }}>
										<span className="crail-tag-string" />
										<span className="crail-tag-card">{item.tag}</span>
									</span>
								)}
							</span>
						</button>
					);
				})}
			</div>

			{size.carousel && count > 1 && (
				<div className="crail-dots" role="group" aria-label={labels.show}>
					{items.map((item, i) => (
						<button
							key={item.id}
							type="button"
							aria-label={`${labels.show} ${item.name}`}
							aria-current={carouselIndex === i}
							onClick={() => {
								stop();
								choose(i);
							}}
						/>
					))}
				</div>
			)}

			<div className="crail-foot">
				<div id={`${uid}-caption`} aria-live="polite" className="crail-caption">
					<p key={current?.id ?? "caption"} className="crail-caption-title">{current ? current.name : caption}</p>
					{current?.description && <p key={`${current.id}-d`} className="crail-caption-text">{current.description}</p>}
				</div>
				{action}
			</div>

			{openIndex !== null && items[openIndex] && (
				<Detail
					uid={uid}
					item={items[openIndex]}
					index={openIndex}
					total={count}
					hanger={hanger}
					labels={labels}
					reduced={reduced}
					source={() => turns.current[openIndex]?.getBoundingClientRect() ?? null}
					onLift={(lift) => setLifted(lift ? openIndex : null)}
					onClose={() => {
						const index = openIndex;
						returnFocus.current = index;
						close();
						impulse(index, (index % 2 ? 1 : -1) * 44);
					}}
				/>
			)}
		</section>
	);
}

function Detail({
	uid,
	item,
	index,
	total,
	hanger,
	labels,
	reduced,
	source,
	onLift,
	onClose,
}: {
	uid: string;
	item: RailGarment;
	index: number;
	total: number;
	hanger: Hanging;
	labels: ClothingRailLabels;
	reduced: boolean;
	source: () => DOMRect | null;
	onLift: (lifted: boolean) => void;
	onClose: () => void;
}) {
	const dialogRef = React.useRef<HTMLDialogElement | null>(null);
	const figureRef = React.useRef<HTMLDivElement | null>(null);
	const spinRef = React.useRef<HTMLDivElement | null>(null);
	const closeRef = React.useRef<HTMLButtonElement | null>(null);
	const [side, setSide] = React.useState<"front" | "back">("front");
	const [shown, setShown] = React.useState(false);
	const angle = React.useRef({ value: 0, target: 0, velocity: 0, raf: 0, last: 0, dragging: false, startX: 0, startAngle: 0 });
	const closing = React.useRef(false);
	const kind = item.kind ?? "tee";
	const color = item.color ?? FALLBACK_COLOR;
	const trim = item.trim ?? mix(color, -0.12);
	const titleId = `${uid}-detail-title`;

	const spin = React.useCallback(() => {
		const a = angle.current;
		const node = spinRef.current;
		const loop = (now: number) => {
			const dt = a.last ? Math.min(0.034, (now - a.last) / 1000) : 1 / 60;
			a.last = now;
			const accel = -90 * (a.value - a.target) - 2 * Math.sqrt(90) * 0.82 * a.velocity;
			a.velocity += accel * dt;
			a.value += a.velocity * dt;
			if (node) node.style.transform = `rotateY(${a.value.toFixed(2)}deg)`;
			if (Math.abs(a.value - a.target) < 0.05 && Math.abs(a.velocity) < 0.05) {
				a.value = a.target;
				if (node) node.style.transform = `rotateY(${a.value}deg)`;
				a.raf = 0;
				a.last = 0;
				return;
			}
			a.raf = requestAnimationFrame(loop);
		};
		if (reduced) {
			a.value = a.target;
			if (node) node.style.transform = `rotateY(${a.value}deg)`;
			return;
		}
		if (!a.raf) a.raf = requestAnimationFrame(loop);
	}, [reduced]);

	const turnTo = React.useCallback(
		(next: "front" | "back") => {
			const a = angle.current;
			const base = Math.round(a.value / 360) * 360;
			a.target = base + (next === "back" ? 180 : 0);
			if (Math.abs(a.target - a.value) > 180) a.target -= 360 * Math.sign(a.target - a.value);
			setSide(next);
			spin();
		},
		[spin],
	);

	// Open as a native modal (focus trap, Esc, inert page), then fly the piece up from the rail.
	React.useLayoutEffect(() => {
		const dialog = dialogRef.current;
		if (dialog && !dialog.open) dialog.showModal();
		closeRef.current?.focus({ preventScroll: true });
		const figure = figureRef.current;
		const from = source();
		let animation: Animation | null = null;
		if (figure && from && !reduced && from.width > 0) {
			const to = figure.getBoundingClientRect();
			const scale = from.height / to.height;
			const dx = from.left + from.width / 2 - (to.left + to.width / 2);
			const dy = from.top - to.top;
			const lift = Math.min(90, Math.abs(dy) * 0.25 + 30);
			onLift(true);
			animation = figure.animate(
				[
					{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
					{ transform: `translate(${dx * 0.4}px, ${dy * 0.4 - lift}px) scale(${((scale + 1) / 2) * 1.03}) rotate(${dx > 0 ? -2.5 : 2.5}deg)`, offset: 0.5 },
					{ transform: "none" },
				],
				{ duration: 680, easing: "cubic-bezier(.22,.85,.3,1)" },
			);
		}
		const raf = requestAnimationFrame(() => setShown(true));
		const spinState = angle.current;
		return () => {
			cancelAnimationFrame(raf);
			animation?.cancel();
			cancelAnimationFrame(spinState.raf);
			onLift(false);
		};
	}, [source, reduced, onLift]);

	const dismiss = React.useCallback(() => {
		if (closing.current) return;
		closing.current = true;
		setShown(false);
		const finish = () => {
			dialogRef.current?.close();
			onClose();
		};
		const figure = figureRef.current;
		const to = source();
		if (!figure || !to || reduced || to.width === 0) return finish();
		const from = figure.getBoundingClientRect();
		const scale = to.height / from.height;
		const dx = to.left + to.width / 2 - (from.left + from.width / 2);
		const dy = to.top - from.top;
		const animation = figure.animate(
			[
				{ transform: "none" },
				{ transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 30}px) scale(${(scale + 1) / 2})`, offset: 0.55 },
				{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
			],
			{ duration: 560, easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" },
		);
		animation.onfinish = finish;
	}, [source, reduced, onClose]);

	const onKeyDown = (event: React.KeyboardEvent) => {
		if (event.key === "ArrowLeft" || event.key === "ArrowRight") turnTo(side === "front" ? "back" : "front");
	};

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby={titleId}
			className="crail-dialog"
			data-shown={shown || undefined}
			onKeyDown={onKeyDown}
			onCancel={(event) => {
				// Esc / back gesture: play the hang-back animation instead of vanishing.
				event.preventDefault();
				dismiss();
			}}
		>
			<div aria-hidden="true" className="crail-scrim" onClick={dismiss} />
			<button ref={closeRef} type="button" onClick={dismiss} className="crail-close">
				{labels.close}
				<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
					<path d="M3 3l10 10M13 3L3 13" />
				</svg>
			</button>
			<div className="crail-detail">
				<div ref={figureRef} className="crail-figure">
					<div aria-hidden="true" className="crail-rope" style={{ top: `calc(-40vh + ${(HOOK_TOP / VB_H) * 100}%)` }} />
					<div
						className="crail-spinner"
						onPointerDown={(event) => {
							const a = angle.current;
							a.dragging = true;
							a.startX = event.clientX;
							a.startAngle = a.value;
							cancelAnimationFrame(a.raf);
							a.raf = 0;
							a.last = 0;
							event.currentTarget.setPointerCapture(event.pointerId);
						}}
						onPointerMove={(event) => {
							const a = angle.current;
							if (!a.dragging) return;
							a.value = clamp(a.startAngle + (event.clientX - a.startX) * 0.45, a.startAngle - 220, a.startAngle + 220);
							if (spinRef.current) spinRef.current.style.transform = `rotateY(${a.value.toFixed(2)}deg)`;
						}}
						onPointerUp={() => {
							const a = angle.current;
							if (!a.dragging) return;
							a.dragging = false;
							const facing = ((a.value % 360) + 360) % 360;
							turnTo(facing > 90 && facing < 270 ? "back" : "front");
						}}
						onPointerCancel={() => {
							angle.current.dragging = false;
							turnTo(side);
						}}
					>
						<div ref={spinRef} className="crail-fill crail-3d">
							{(["front", "back"] as const).map((face) => (
								<div key={face} className="crail-fill crail-face" data-back={face === "back" || undefined} style={garmentVars(color)}>
									<Hanger uid={uid} side={face} kind={item.image ? null : kind} material={hanger} />
									{item.image ? (
										<Photo src={(face === "back" ? item.backImage : undefined) ?? item.image} alt={face === "front" ? item.name : ""} full={hanger === "none"} />
									) : (
										<Fabric uid={uid} kind={kind} side={face} color={color} trim={trim} print={face === "back" ? item.backPrint : item.print} ink={item.ink} picture={face === "front" ? item.printImage : undefined} />
									)}
								</div>
							))}
						</div>
					</div>
				</div>
				<div className="crail-info">
					<p className="crail-count">
						{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
					</p>
					<h3 id={titleId} className="crail-title">{item.name}</h3>
					{item.description && <p className="crail-desc">{item.description}</p>}
					{item.details && item.details.length > 0 && (
						<ul className="crail-chips">
							{item.details.map((detail) => <li key={detail}>{detail}</li>)}
						</ul>
					)}
					<div role="group" aria-label={`${labels.front} / ${labels.back}`} className="crail-sides">
						{(["front", "back"] as const).map((face) => (
							<button key={face} type="button" aria-pressed={side === face} onClick={() => turnTo(face)}>
								{face === "front" ? labels.front : labels.back}
							</button>
						))}
					</div>
				</div>
			</div>
		</dialog>
	);
}
