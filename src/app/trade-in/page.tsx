import { registerTrade } from "./actions";
import { prisma } from "@/lib/prisma";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import { settings } from "@/lib/retail-settings";
import { money } from "@/lib/shop";
import Link from "next/link";
export default async function Trade({
  searchParams,
}: {
  searchParams: Promise<{
    device?: string;
    grade?: string;
    battery?: string;
    reference?: string;
  }>;
}) {
  const { device, grade, battery, reference } = await searchParams,
    s = await settings();
  const shops = await prisma.merchant.findMany({
    where: { isActive: true },
    select: { name: true, id: true },
  });
  const row = s.tradeRates.find((r) => r.model + " · " + r.storage === device);
  const factor =
    grade === "Excellent"
      ? 1
      : grade === "Good"
        ? 0.8
        : grade === "Fair"
          ? 0.55
          : 0;
  const health = Number(battery),
    valid =
      row && factor && Number.isInteger(health) && health >= 0 && health <= 100;
  return (
    <>
      <ShopNav />
      <main className="local-shop">
        <h1>Value your phone</h1>
        {reference && (
          <p>Assessment requested. Save your reference {reference}.</p>
        )}
        <p>
          Choose your model, capacity and condition. The shop checks the device
          before confirming cash or purchase credit.
        </p>
        {s.tradeRates.length > 0 && (
          <form>
            <label>
              Model &amp; storage
              <select name="device" defaultValue={device}>
                {s.tradeRates.map((r) => (
                  <option key={r.model + r.storage}>
                    {r.model} · {r.storage}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Condition
              <select name="grade" defaultValue={grade}>
                {["Excellent", "Good", "Fair"].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label>
              Battery health %
              <input
                name="battery"
                type="number"
                min={0}
                max={100}
                required
                defaultValue={battery}
              />
            </label>
            <button>Get estimate</button>
          </form>
        )}
        {valid && (
          <p>
            Indicative value{" "}
            {money(
              Math.round(row.excellent * factor * (health < 80 ? 0.85 : 1)),
            )}
            . Final valuation follows inspection.
          </p>
        )}
        {valid && (
          <form action={registerTrade}>
            <input name="device" type="hidden" value={device} />
            <input name="grade" type="hidden" value={grade} />
            <input name="battery" type="hidden" value={battery} />
            <label>
              Preferred settlement
              <select name="settlement">
                <option value="cash">Cash</option>
                <option value="credit">Credit towards a purchase</option>
              </select>
            </label>
            <label>
              Assessment shop
              <select name="shop">
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <p>
              Estimate valid for 7 days, subject to inspection. Back up your
              phone before handover.
            </p>
            <button>Register assessment</button>
          </form>
        )}
        <Link href="/help/trade-in">Arrange a shop assessment →</Link>
      </main>
      <ShopFooter />
    </>
  );
}
