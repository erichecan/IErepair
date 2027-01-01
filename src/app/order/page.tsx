import Link from "next/link";
import { pay } from "./payment";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import { prisma } from "@/lib/prisma";
import { money, shopItems } from "@/lib/shop";
import { settings } from "@/lib/retail-settings";
import Basket from "@/app/cart/basket";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Checkout | Fonfix",
  robots: { index: false },
};
export default async function Order({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; track?: string }>;
}) {
  const { ref, track } = await searchParams;
  const isTracking = Boolean(ref || track);
  const order = ref && ref.length === 36
    ? await prisma.shopOrder.findUnique({
        where: { reference: ref },
        select: {
          status: true,
          payment: true,
          deliveryAddress: true,
          totalCents: true,
          merchant: { select: { name: true, address: true, phone: true } },
        },
      })
    : null;
  const s = !isTracking ? await settings() : null;
  const items = !isTracking ? await shopItems() : [];
  return (
    <>
      <RepairSiteHeader />
      {isTracking ? (
        <main className="local-shop order-track-page">
          <Link href="/order?track=1">Checkout</Link>
          <h1>Track your order</h1>
          <form action="/order" method="get" className="order-track-form">
            <label>Order reference <input name="ref" required defaultValue={ref} /></label>
            <button>Track order</button>
          </form>
          {order ? (
            <section className="order-status-card">
              <h2>{order.deliveryAddress && order.status === "collected" ? "DISPATCHED" : order.status.toUpperCase()}</h2>
              <p>{order.merchant.name} · {money(order.totalCents)}</p>
              <p>{order.merchant.address} {order.merchant.phone}</p>
              <p>Payment · {order.payment}</p>
              {["ready", "requested"].includes(order.status) && ["pending", "unpaid"].includes(order.payment) && process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.SITE_URL && (
                <form action={pay}><input type="hidden" name="ref" value={ref} /><button>Pay securely by card</button></form>
              )}
              <p>Save this reference to check collection progress or contact your shop for aftercare.</p>
            </section>
          ) : ref ? <p>Order not found. Check the full reference.</p> : <p>Enter the reference from your confirmation email to see your order status.</p>}
        </main>
      ) : (
        <main className="local-shop checkout order-checkout">
          <div className="checkout-heading"><p>Home / Basket / Checkout</p><h1>Checkout</h1><span>Secure your order for delivery or local collection.</span></div>
          <Basket
            items={items}
            rates={{
              standard: s!.standard,
              express: s!.express,
              freeAt: s!.freeAt,
              giftAt: s!.giftAt,
              giftActive: s!.giftActive && Date.parse(s!.ends) > Date.now(),
              code: s!.code,
              percent: Date.parse(s!.ends) > Date.now() ? s!.discountPercent : 0,
            }}
            deliveryEnabled={Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.SITE_URL)}
          />
          <Link className="checkout-track-link" href="/order?track=1">Already placed an order? Track it →</Link>
        </main>
      )}
      <RepairSiteFooter />
    </>
  );
}
