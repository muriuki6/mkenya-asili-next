/**
 * One-off repair for orders placed with a KES receipt before checkout converted
 * the amount. Those rows hold a USD figure under a KES label, so the admin
 * screens print "Ksh 42" for what was a $42 order.
 *
 * Safe to run more than once: the cheapest piece is $30 (Ksh 3,870), so a KES
 * order totalling under Ksh 1,000 is certainly an unconverted USD amount, and a
 * converted one never matches. Dry run by default.
 *
 *   npx tsx scripts/repair-kes-orders.ts           # show what would change
 *   npx tsx scripts/repair-kes-orders.ts --apply   # change it
 */
import Database from "better-sqlite3";
import path from "path";
import { usdToKes } from "../src/lib/money";

const apply = process.argv.includes("--apply");
const file = path.join(process.cwd(), "dev.db");
const db = new Database(file);

const bad = db
  .prepare("select id, total_amount from orders where currency = 'KES' and total_amount < 1000")
  .all() as { id: string; total_amount: number }[];

if (bad.length === 0) {
  console.log("Nothing to repair.");
  process.exit(0);
}

for (const o of bad) {
  console.log(`${o.id.slice(0, 8)}  Ksh ${o.total_amount}  ->  Ksh ${usdToKes(o.total_amount)}`);
}

if (!apply) {
  console.log("\nDry run. Re-run with --apply to write these changes.");
  process.exit(0);
}

const fixOrder = db.prepare("update orders set total_amount = ? where id = ?");
const items = db.prepare("select id, unit_price from order_items where order_id = ? and unit_price < 1000");
const fixItem = db.prepare("update order_items set unit_price = ? where id = ?");

db.transaction(() => {
  for (const o of bad) {
    for (const it of items.all(o.id) as { id: string; unit_price: number }[]) {
      fixItem.run(usdToKes(it.unit_price), it.id);
    }
    fixOrder.run(usdToKes(o.total_amount), o.id);
  }
})();
console.log(`\nRepaired ${bad.length} order(s).`);
