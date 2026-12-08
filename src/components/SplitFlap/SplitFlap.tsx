import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import "./SplitFlap.css";

export const DEFAULT_CHARSET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/!?&";

export interface SplitFlapProps {
	/** One line, or an array of lines. Ignored when `cycle` is set. */
	text?: string | string[];
	/** Cells per line. Defaults to the longest line. Shorter lines are padded with blanks. */
	length?: number;
	/** Time of one flip step, in ms. */
	flipMs?: number;
	/** Extra start delay per column, in ms, so a word ripples in. */
	stagger?: number;
	/** Characters a cell can show, in flip order. A blank is always added first. */
	charset?: string;
	/** Rotate through several messages by itself. */
	cycle?: { messages: (string | string[])[]; intervalMs?: number };
	theme?: "dark" | "light";
	/** Largest character height in px; it shrinks to fit the width available. */
	size?: number;
	className?: string;
}

function useReducedMotion() {
	const [reduce, setReduce] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		const on = () => setReduce(mq.matches);
		mq.addEventListener("change", on);
		return () => mq.removeEventListener("change", on);
	}, []);
	return reduce;
}

interface CellProps { target: number; seq: string[]; flipMs: number; delay: number; reduce: boolean }

/** One character cell: steps through `seq` one flip at a time until it reaches `target`. */
function Cell({ target, seq, flipMs, delay, reduce }: CellProps) {
	const [s, setS] = useState({ cur: reduce ? target : 0, prev: reduce ? target : 0, tick: 0 });
	const curRef = useRef(s.cur);

	useEffect(() => {
		if (reduce) {
			curRef.current = target;
			setS({ cur: target, prev: target, tick: 0 });
			return;
		}
		let t: number;
		// Retargets from wherever the cell is now; a new target never restarts from blank.
		const step = () => {
			if (curRef.current === target) return;
			const prev = curRef.current;
			const next = (prev + 1) % seq.length;
			curRef.current = next;
			setS((p) => ({ cur: next, prev, tick: p.tick + 1 }));
			t = window.setTimeout(step, flipMs);
		};
		t = window.setTimeout(step, delay);
		return () => clearTimeout(t);
	}, [target, seq, flipMs, delay, reduce]);

	const half = (i: number) => <span className="sfl-ch">{seq[i]}</span>;
	return (
		<span className="sfl-cell" aria-hidden="true">
			<span className="sfl-half sfl-top">{half(s.cur)}</span>
			<span className="sfl-half sfl-bot">{half(s.prev)}</span>
			{s.tick > 0 && (
				<>
					<span key={`t${s.tick}`} className="sfl-half sfl-flap sfl-flap-top">{half(s.prev)}</span>
					<span key={`b${s.tick}`} className="sfl-half sfl-flap sfl-flap-bot">{half(s.cur)}</span>
				</>
			)}
		</span>
	);
}

const toLines = (m: string | string[]) => (Array.isArray(m) ? m : [m]);

export function SplitFlap({ text = "", length, flipMs = 70, stagger = 40, charset = DEFAULT_CHARSET, cycle, theme = "dark", size = 56, className }: SplitFlapProps) {
	const reduce = useReducedMotion();
	const seq = useMemo(() => Array.from(new Set([" ", ...Array.from(charset)])), [charset]);
	const [msg, setMsg] = useState(0);
	const count = cycle?.messages.length ?? 0;
	const interval = cycle?.intervalMs ?? 4000;

	useEffect(() => {
		if (count < 2 || reduce) return; // auto-rotating text stops for reduced motion
		const id = window.setInterval(() => setMsg((m) => (m + 1) % count), interval);
		return () => clearInterval(id);
	}, [count, interval, reduce]);

	const lines = toLines(cycle ? cycle.messages[msg % count] : text);
	const n = length ?? Math.max(1, ...lines.map((l) => l.length));
	const index = (c: string) => {
		const i = seq.indexOf(c);
		if (i >= 0) return i;
		const j = seq.indexOf(c.toUpperCase());
		return j >= 0 ? j : 0;
	};

	return (
		<div className={`sfl-wrap${className ? ` ${className}` : ""}`}>
			<div className="sfl-board" data-theme={theme} style={{ "--sfl-n": n, "--sfl-size": `${size}px`, "--sfl-ms": `${flipMs}ms` } as CSSProperties}>
				<span className="sfl-sr" aria-live="polite" aria-atomic="true">{lines.join(", ")}</span>
				{lines.map((line, row) => (
					<div className="sfl-line" key={row} aria-hidden="true">
						{Array.from({ length: n }, (_, col) => (
							<Cell key={col} seq={seq} target={index(line[col] ?? " ")} flipMs={flipMs} delay={col * stagger} reduce={reduce} />
						))}
					</div>
				))}
			</div>
		</div>
	);
}
