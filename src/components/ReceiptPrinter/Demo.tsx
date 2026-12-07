import { ReceiptPrinter } from "./ReceiptPrinter";

export const meta = {
	name: "Receipt Printer",
	blurb: "Content prints out of a little machine, line by line, as you scroll.",
	category: "Scroll effects",
	scroll: true,
};

const card = { padding: "28px 30px 46px", fontSize: 13 };
const row = { display: "flex", justifyContent: "space-between", margin: "0 0 10px" };

export default function Demo() {
	return (
		<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 40 }}>
			<ReceiptPrinter>
				<div style={card}>
					<p style={row}>
						<span>Your business website</span>
						<small style={{ color: "#6d756b" }}>One-time payment</small>
					</p>
					<p style={{ fontSize: 64, letterSpacing: -3, margin: "18px 0" }}>
						$299<span style={{ fontSize: 13, letterSpacing: 0, color: "#626868" }}> / once</span>
					</p>
					<p>✓ Custom design · ✓ SEO ready · ✓ Hosting included</p>
				</div>
			</ReceiptPrinter>

			<ReceiptPrinter working="Brewing…" done="✓ Order #0042 ready" teeth={24} toothDepth={8}>
				<div style={card}>
					<p style={row}><span>Flat white</span><span>$4.50</span></p>
					<p style={row}><span>Croissant</span><span>$3.25</span></p>
					<p style={{ ...row, borderTop: "1px dashed #ccc", paddingTop: 10, fontWeight: 600 }}>
						<span>Total</span><span>$7.75</span>
					</p>
				</div>
			</ReceiptPrinter>
		</div>
	);
}
