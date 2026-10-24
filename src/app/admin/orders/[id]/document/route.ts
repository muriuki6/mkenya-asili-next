import { NextResponse } from "next/server";
import { authorise } from "@/lib/admin/database/api-auth";
import { recordAudit } from "@/lib/admin/audit";
import { getAdminOrderDetail } from "@/lib/queries/admin";
import { formatMoney, formatUSD, formatDate } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** GET ?type=invoice|packing → a standalone printable page (use the browser's Print / Save as PDF). */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const auth = await authorise("orders.view");
  if (!auth.ok) return auth.response;
  const type = new URL(req.url).searchParams.get("type") === "packing" ? "packing" : "invoice";
  const data = await getAdminOrderDetail(params.id);
  if (!data) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  const { order, items } = data;

  await recordAudit({
    actorId: auth.actor.id,
    actorName: auth.actor.name,
    action: `order.document.${type}`,
    resource: order.id
  });

  const biz = await getSettings();
  const bizName = biz["business.name"] || "Mkenya Asili";
  const contact = [biz["business.address"], biz["business.email"], biz["business.phone"]].filter(Boolean).map(esc).join("<br>");
  const ref = order.id.slice(0, 8).toUpperCase();
  const rows = items
    .map((i) =>
      type === "invoice"
        ? `<tr><td>${esc(i.designName)}<br><small>${esc(i.braceletCode)}</small></td><td class="n">1</td><td class="n">${esc(formatUSD(i.unitPrice))}</td></tr>`
        : `<tr><td>${esc(i.designName)}</td><td>${esc(i.braceletCode)}</td><td class="box">&#9744;</td></tr>`
    )
    .join("");

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${type === "invoice" ? "Invoice" : "Packing slip"} ${esc(ref)}</title>
<style>
body{font:15px/1.5 Inter,system-ui,sans-serif;color:#1a1714;max-width:760px;margin:2rem auto;padding:0 1.25rem}
h1{font:600 1.9rem Georgia,serif;margin:0}.muted{color:#6b645c}.top{display:flex;justify-content:space-between;gap:2rem;border-bottom:2px solid #8f1725;padding-bottom:1rem}
table{width:100%;border-collapse:collapse;margin-top:1.5rem}th,td{text-align:left;padding:.6rem .4rem;border-bottom:1px solid #ddd}th{font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:#6b645c}
.n{text-align:right}.box{font-size:1.4rem}.tot{font-weight:700;font-size:1.1rem}small{color:#6b645c}
button{margin:0 0 1rem;padding:.6rem 1.2rem;border-radius:99px;border:0;background:#8f1725;color:#fff;font-weight:600;cursor:pointer}
@media print{button{display:none}body{margin:0}}
</style></head><body>
<button onclick="window.print()">Print / Save as PDF</button>
<div class="top"><div><h1>${esc(bizName)}</h1><div class="muted">${contact}</div><div class="muted">${type === "invoice" ? "Invoice" : "Packing slip"}</div></div>
<div style="text-align:right"><div><b>Order ${esc(ref)}</b></div><div class="muted">${esc(formatDate(order.createdAt))}</div><div class="muted">Status: ${esc(order.status)}</div></div></div>
<p><b>Ship to</b><br>${esc(order.shippingName)}<br>${esc(order.shippingLine1)}<br>${esc(order.shippingCity)}, ${esc(order.shippingCountry)}</p>
${type === "invoice" ? `<p class="muted">Billed to ${esc(order.customerName)} &lt;${esc(order.customerEmail)}&gt;</p>` : ""}
<table><thead>${type === "invoice" ? "<tr><th>Item</th><th class=n>Qty</th><th class=n>Price (USD)</th></tr>" : "<tr><th>Design</th><th>Piece code</th><th>Packed</th></tr>"}</thead><tbody>${rows}</tbody></table>
${type === "invoice" ? `${order.subtotalAmount !== null ? `<p class="n muted">Items: ${esc(formatMoney(order.subtotalAmount, order.currency))}${order.discountAmount > 0 ? `<br>Discount${order.discountCode ? ` (${esc(order.discountCode)})` : ""}: −${esc(formatMoney(order.discountAmount, order.currency))}` : ""}${order.shippingMethodName ? `<br>Delivery (${esc(order.shippingMethodName)}): ${esc(formatMoney(order.shippingAmount, order.currency))}` : ""}${order.taxAmount > 0 ? `<br>Tax: ${esc(formatMoney(order.taxAmount, order.currency))}` : ""}</p>` : ""}<p class="n tot">Total: ${esc(formatMoney(order.totalAmount, order.currency))}</p>` : `<p class="muted">${items.length} piece${items.length === 1 ? "" : "s"}.</p>`}
</body></html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
  });
}
