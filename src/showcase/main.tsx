import { type ComponentType, StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./showcase.css";

type Meta = { name: string; blurb: string; category?: string; scroll?: boolean };
type DemoModule = { default: ComponentType; meta: Meta };

// Every components/<Name>/Demo.tsx shows up here on its own; no registry to update.
const demos = import.meta.glob<DemoModule>("../components/*/Demo.tsx", { eager: true });
const sources = import.meta.glob<string>("../components/*/*.{tsx,css,md}", { query: "?raw", import: "default", eager: true });

const entries = Object.entries(demos)
	.map(([path, mod]) => {
		const folder = path.split("/")[2];
		const files = Object.entries(sources)
			.filter(([p]) => p.split("/")[2] === folder)
			.map(([p, code]) => ({ name: p.split("/")[3], code }))
			// component first, then its CSS, the demo, and the prompt last
			.sort((a, b) => rank(a.name, folder) - rank(b.name, folder));
		return { folder, Demo: mod.default, meta: { category: "Other", ...mod.meta }, files };
	})
	.sort((a, b) => a.meta.name.localeCompare(b.meta.name));
type Entry = (typeof entries)[number];

function rank(file: string, folder: string) {
	const order = [`${folder}.tsx`, `${folder}.css`, "Demo.tsx", "prompt.md"];
	const i = order.indexOf(file);
	return i === -1 ? 2.5 : i;
}

const categories = [...new Set(entries.map((e) => e.meta.category))].sort();
const demoUrl = (folder: string) => `?demo=${encodeURIComponent(folder)}`;

/* ── Isolated demo page, loaded in an iframe so viewport media queries,
   scroll triggers and scroll locks behave as they would on a real page. ── */
function DemoPage({ entry }: { entry: Entry }) {
	const { Demo, meta } = entry;
	return (
		<div className="sc-demo" data-thumb={new URLSearchParams(location.search).has("thumb") || undefined} data-scroll={(meta.scroll && new URLSearchParams(location.search).has("scroll")) || undefined}>
			<Demo />
		</div>
	);
}

/* ── Hash routing: #/ is the library, #/c/<Folder> a component page. ── */
function useHash() {
	const [hash, setHash] = useState(location.hash);
	useEffect(() => {
		const on = () => {
			setHash(location.hash);
			window.scrollTo(0, 0);
		};
		addEventListener("hashchange", on);
		return () => removeEventListener("hashchange", on);
	}, []);
	return hash;
}

function useCopy() {
	const [copied, setCopied] = useState<string | null>(null);
	const copy = async (key: string, text: string) => {
		await navigator.clipboard.writeText(text);
		setCopied(key);
		setTimeout(() => setCopied((k) => (k === key ? null : k)), 1500);
	};
	return { copied, copy };
}

// In-page jumps scroll instead of changing the hash, because useHash scrolls to the top on every hash change.
const jump = (id: string) => (e: { preventDefault(): void }) => {
	e.preventDefault();
	const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
	document.getElementById(id)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
};

/** Header: see-through over the hero video, glass once you scroll past it.
    "Library" opens a two-panel card (dark feature card | light list of components). */
function TopBar({ onSearch, home }: { onSearch?: () => void; home?: boolean }) {
	const [over, setOver] = useState(!!home);
	const [open, setOpen] = useState(false);
	const menu = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!home) return setOver(false);
		const on = () => setOver(scrollY < innerHeight - 80);
		on();
		addEventListener("scroll", on, { passive: true });
		return () => removeEventListener("scroll", on);
	}, [home]);

	useEffect(() => {
		if (!open) return;
		const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
		const click = (e: PointerEvent) => !menu.current?.contains(e.target as Node) && setOpen(false);
		addEventListener("keydown", key);
		addEventListener("pointerdown", click);
		return () => {
			removeEventListener("keydown", key);
			removeEventListener("pointerdown", click);
		};
	}, [open]);

	// A mouse click only opens (hover already did); keyboard (detail 0) toggles.
	const go = (id: string) => (e: { preventDefault(): void }) => {
		setOpen(false);
		if (home) jump(id)(e);
	};

	return (
		<header className="sc-top" data-over={over || undefined}>
			<div className="sc-top-inner">
				<a href="#/" className="sc-mark">
					<img alt="" className="sc-mark-glyph" src="/logo.png" width="24" height="24" />Steal like an artist
				</a>
				<nav aria-label="Main" className="sc-nav">
					<div className="sc-menu" ref={menu} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
						<button type="button" aria-expanded={open} aria-controls="sc-menu-panel" onClick={(e) => setOpen((o) => (e.detail === 0 ? !o : true))}>
							Library <span aria-hidden="true" className="sc-caret">⌄</span>
						</button>
						<div id="sc-menu-panel" className="sc-menu-panel" data-open={open || undefined}>
							<div className="sc-menu-feature">
								<span className="sc-menu-label">The library</span>
								<img src="/hero/cliff-poster.webp" alt="" />
								<strong>Find your next favourite.</strong>
								<p>Hand-picked, crafted from scratch.</p>
								<a className="sc-btn" data-variant="light" href="#/" onClick={go("library")}>
									See all {entries.length}
								</a>
							</div>
							<div className="sc-menu-list">
								<span className="sc-menu-label">Components</span>
								<ul>
									{entries.map((e) => (
										<li key={e.folder}>
											<a href={`#/c/${e.folder}`} onClick={() => setOpen(false)}>
												<strong>{e.meta.name}</strong>
												<span>{e.meta.category}</span>
											</a>
										</li>
									))}
								</ul>
							</div>
						</div>
					</div>
					<a href="#/" onClick={go("how")}>How it's made</a>
				</nav>
				<div className="sc-top-actions">
					<button type="button" className="sc-top-search" aria-label="Search" onClick={onSearch ?? (() => (location.hash = "#/?search"))}>
						<SearchIcon />
					</button>
					<a className="sc-top-search" href={REPO} target="_blank" rel="noopener noreferrer" aria-label="Source on GitHub (opens in a new tab)" title="Open source on GitHub">
						<GitHubIcon />
					</a>
					<a className="sc-pill" href="#/" onClick={go("library")}>Browse library</a>
				</div>
			</div>
		</header>
	);
}

/** Dark closing panel: call to action, then the footer. */
function Slab({ home }: { home?: boolean }) {
	return (
		<div className="sc-slab-wrap">
			<footer className="sc-slab">
				<div className="sc-slab-cta">
					<h2 className="sc-h2">Build something good.</h2>
					<p className="sc-lede">Take a piece, make it yours, and share what you build with the community.</p>
					<div className="sc-btns">
						<a className="sc-btn" data-variant="light" href="#/" onClick={home ? jump("library") : undefined}>
							Browse the library →
						</a>
						<a className="sc-btn sc-btn-src" data-variant="ghost" href={REPO} target="_blank" rel="noopener noreferrer">
							<GitHubIcon /> View source<span className="sc-sr"> on GitHub (opens in a new tab)</span>
						</a>
					</div>
				</div>
				<div className="sc-slab-foot">
					<span className="sc-mark">
						<img alt="" className="sc-mark-glyph" src="/logo.png" width="24" height="24" />Steal like an artist
					</span>
					<span>{entries.length} pieces, crafted with care</span>
				</div>
			</footer>
		</div>
	);
}

/** Hero panel background: a looping video on wide screens, the still poster on phones and for reduced motion. */
const videoQuery = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
function HeroMedia() {
	const [video, setVideo] = useState(() => matchMedia(videoQuery).matches);
	useEffect(() => {
		const mq = matchMedia(videoQuery);
		const on = () => setVideo(mq.matches);
		mq.addEventListener("change", on);
		return () => mq.removeEventListener("change", on);
	}, []);
	return (
		<div className="sc-cover-media" aria-hidden="true">
			{video ? (
				<video autoPlay muted loop playsInline preload="auto" poster="/hero/cliff-poster.webp">
					<source src="/hero/cliff-loop.webm" type="video/webm" />
					<source src="/hero/cliff-loop.mp4" type="video/mp4" />
				</video>
			) : (
				<picture>
					<source srcSet="/hero/cliff-poster.webp" type="image/webp" />
					<img src="/hero/cliff-poster.jpg" alt="" />
				</picture>
			)}
		</div>
	);
}

const steps = [
	["Spot it", "An idea worth building. Notice what makes it feel good."],
	["Craft it", "From scratch, as a React component, until it feels just right."],
	["Share it", "Open source, with a prompt to rebuild it. The best pieces make the library."],
];

const REPO = "https://github.com/HemVaria/steal-like-an-artist";
const GitHubIcon = () => (
	<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
		<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
	</svg>
);
const SearchIcon = () => (
	<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
		<circle cx="11" cy="11" r="7" />
		<path d="m20 20-3.5-3.5" />
	</svg>
);

function Card({ entry }: { entry: Entry }) {
	return (
		<li className="sc-card">
			<a href={`#/c/${entry.folder}`} className="sc-card-thumb" aria-label={entry.meta.name}>
				{/* Live preview of the demo's first variation, rendered at 2.5x and scaled down. */}
				<iframe src={`${demoUrl(entry.folder)}&thumb`} title="" tabIndex={-1} loading="lazy" aria-hidden="true" />
			</a>
			<div className="sc-card-meta">
				<h3>
					<a href={`#/c/${entry.folder}`}>{entry.meta.name}</a>
				</h3>
				<span>{entry.meta.category}</span>
			</div>
		</li>
	);
}

function Library({ focusSearch }: { focusSearch: boolean }) {
	const [query, setQuery] = useState("");
	const [cat, setCat] = useState<string | null>(null);
	const input = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (focusSearch) input.current?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				input.current?.focus();
			}
		};
		addEventListener("keydown", onKey);
		return () => removeEventListener("keydown", onKey);
	}, [focusSearch]);

	const q = query.trim().toLowerCase();
	const shown = entries.filter(
		(e) => (!cat || e.meta.category === cat) && (!q || `${e.meta.name} ${e.meta.blurb} ${e.meta.category}`.toLowerCase().includes(q)),
	);

	return (
		<>
			<TopBar home onSearch={() => input.current?.focus()} />
			<section className="sc-cover">
				<HeroMedia />
				<div className="sc-cover-inner">
				<div className="sc-intro">
					<h1 className="sc-title">
						Making the internet
						<br />
						a little <em className="sc-accent">less boring</em>
						<br />
						<em className="sc-accent">together.</em>
					</h1>
					<p className="sc-lede">Because why not? Original React components crafted from scratch, and an open community for builders who refuse to ship generic interfaces.</p>
					<div className="sc-btns">
						<a className="sc-btn" data-variant="light" href="#/" onClick={jump("library")}>
							Explore components →
						</a>
						<a className="sc-btn sc-btn-src" data-variant="ghost" href={REPO} target="_blank" rel="noopener noreferrer">
							<GitHubIcon /> Join the community<span className="sc-sr"> on GitHub (opens in a new tab)</span>
						</a>
					</div>
					</div>
				</div>
			</section>
			<main className="sc-page">
				<section className="sc-section" id="library">
				<div className="sc-head-row">
					<div>
						<h2 className="sc-h2">The library</h2>
						<p className="sc-lede">The best of the bunch, hand-picked and crafted from scratch.</p>
					</div>
					<label className="sc-search">
						<SearchIcon />
						<input ref={input} type="search" placeholder="Search a navbar, a pricing effect, a scroll trick…" aria-label="Search components" value={query} onChange={(e) => setQuery(e.target.value)} />
						<kbd>⌘K</kbd>
					</label>
				</div>

				<div className="sc-chips" role="group" aria-label="Categories">
					<button type="button" className="sc-chip" aria-pressed={cat === null} onClick={() => setCat(null)}>
						All <small>{entries.length}</small>
					</button>
					{categories.map((c) => (
						<button key={c} type="button" className="sc-chip" aria-pressed={cat === c} onClick={() => setCat(cat === c ? null : c)}>
							{c} <small>{entries.filter((e) => e.meta.category === c).length}</small>
						</button>
					))}
				</div>

				{shown.length ? (
					<ul className="sc-grid">
						{shown.map((e) => <Card key={e.folder} entry={e} />)}
					</ul>
				) : (
					<p className="sc-empty">Nothing matches “{query}”.</p>
				)}
				</section>

				<section className="sc-section sc-split" id="how">
					<div>
						<h2 className="sc-h2">Craft, share, ship.</h2>
						<p className="sc-lede">Every piece is built by hand, then shared with everyone.</p>
					</div>
					<ol className="sc-steps">
						{steps.map(([title, text], i) => (
							<li key={title}>
								<span>{String(i + 1).padStart(2, "0")}</span>
								<h3>{title}</h3>
								<p>{text}</p>
							</li>
						))}
					</ol>
				</section>
			</main>
			<Slab home />
		</>
	);
}

function Detail({ entry }: { entry: Entry }) {
	const { meta, folder, files } = entry;
	const [file, setFile] = useState(files[0]?.name);
	const [phone, setPhone] = useState(false);
	const { copied, copy } = useCopy();
	const prompt = files.find((f) => f.name === "prompt.md")?.code;
	const current = files.find((f) => f.name === file) ?? files[0];
	const more = entries.filter((e) => e.folder !== folder);

	return (
		<>
			<TopBar />
			<main className="sc-page" data-detail>
				<nav className="sc-crumbs" aria-label="Breadcrumb">
					<a href="#/">Library</a>
					<span aria-hidden="true">›</span>
					<span>{meta.category}</span>
					<span aria-hidden="true">›</span>
					<span aria-current="page">{meta.name}</span>
				</nav>

				<section className="sc-hero">
					<div className="sc-hero-info">
						<h1>{meta.name}</h1>
						<p className="sc-sub">
							{meta.category} <span aria-hidden="true">•</span> {files.length} files
						</p>
						{prompt && (
							<button type="button" className="sc-primary" onClick={() => copy("prompt", prompt)}>
								{copied === "prompt" ? "Copied" : "Copy prompt"}
							</button>
						)}
					</div>

					<div className="sc-preview">
						<div className="sc-preview-frame" data-phone={phone || undefined}>
							{/* Scroll-driven demos get scroll room here only; thumbnails show the finished state. */}
							<iframe src={demoUrl(folder) + (meta.scroll ? "&scroll" : "")} title={`${meta.name} preview`} />
						</div>
						<div className="sc-preview-tools">
							<div className="sc-seg" role="group" aria-label="Preview width">
								<button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Desktop</button>
								<button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>Phone</button>
							</div>
							<a className="sc-open" href={demoUrl(folder)} target="_blank" rel="noreferrer">Open ↗</a>
						</div>
					</div>
				</section>

				<section className="sc-about">
					<div>
						<h2 className="sc-section-tab">About</h2>
						<p>{meta.blurb}</p>
					</div>
					<dl className="sc-facts">
						<dt>Category</dt><dd>{meta.category}</dd>
						<dt>Folder</dt><dd><code>src/components/{folder}</code></dd>
					</dl>
				</section>

				<section className="sc-code">
					<h2>Code</h2>
					<p className="sc-muted">Drop the folder into any React project, or hand the prompt to your coding agent.</p>
					<div className="sc-codebox">
						<div className="sc-codebar">
							<div className="sc-files" role="tablist">
								{files.map((f) => (
									<button key={f.name} type="button" role="tab" aria-selected={f.name === current?.name} onClick={() => setFile(f.name)}>
										{f.name}
									</button>
								))}
							</div>
							{current && (
								<button type="button" className="sc-copy" onClick={() => copy(current.name, current.code)}>
									{copied === current.name ? "Copied" : "Copy"}
								</button>
							)}
						</div>
						<pre><code>{current?.code}</code></pre>
					</div>
				</section>

				{more.length > 0 && (
					<section className="sc-more">
						<h2>More from the library</h2>
						<ul className="sc-grid">
							{more.map((e) => <Card key={e.folder} entry={e} />)}
						</ul>
					</section>
				)}
			</main>
			<Slab />
		</>
	);
}

function App() {
	const hash = useHash();
	const folder = hash.match(/^#\/c\/([^/?]+)/)?.[1];
	const entry = folder && entries.find((e) => e.folder === folder);
	return entry ? <Detail key={entry.folder} entry={entry} /> : <Library focusSearch={hash.includes("search")} />;
}

const demoFolder = new URLSearchParams(location.search).get("demo");
const demoEntry = demoFolder && entries.find((e) => e.folder === demoFolder);
if (demoEntry) document.documentElement.dataset.demo = "";

createRoot(document.getElementById("root")!).render(<StrictMode>{demoEntry ? <DemoPage entry={demoEntry} /> : <App />}</StrictMode>);
