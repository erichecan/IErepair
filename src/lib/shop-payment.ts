import Stripe from "stripe";
import { prisma } from "./prisma";
export function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) throw Error("Payments unavailable");
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}
export async function startPayment(ref: string) {
  const stripe = stripeClient();
  const order = await prisma.shopOrder.findUniqueOrThrow({
    where: { reference: ref },
  });
  if (
    !["ready", "requested"].includes(order.status) ||
    !["unpaid", "pending"].includes(order.payment)
  )
    throw Error("Order is not payable");
  if (order.paymentSession && order.payment === "pending") {
    const session = await stripe.checkout.sessions.retrieve(
      order.paymentSession,
    );
    if (session.url && session.status === "open") return session.url;
    if (session.status === "expired") {
      await prisma.shopOrder.updateMany({
        where: {
          reference: ref,
          payment: "pending",
          paymentSession: session.id,
        },
        data: { payment: "unpaid" },
      });
      throw Error("Session expired. Please start payment again.");
    }
    throw Error("Payment status is being updated. Refresh shortly.");
  }
  const locked = await prisma.shopOrder.updateMany({
    where: { reference: ref, status: order.status, payment: order.payment },
    data: { payment: "pending" },
  });
  if (!locked.count) throw Error("Order changed");
  const back = new URL("/order", process.env.SITE_URL);
  back.searchParams.set("ref", ref);
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types:
        process.env.STRIPE_KLARNA_ENABLED === "1"
          ? ["card", "klarna"]
          : ["card"],
      client_reference_id: ref,
      customer_email: order.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: order.totalCents,
            product_data: { name: "TICTECH order " + ref.slice(0, 8) },
          },
        },
      ],
      success_url: back.href,
      cancel_url: back.href,
    },
    {
      idempotencyKey:
        "ie-shop-" + ref + "-" + (order.paymentSession || "first"),
    },
  );
  await prisma.shopOrder.updateMany({
    where: { reference: ref, payment: "pending" },
    data: { paymentSession: session.id },
  });
  if (!session.url) throw Error("Payment session unavailable");
  return session.url;
}

export async function refundShopOrder(shop: number, reference: string) {
  const order = await prisma.shopOrder.findFirstOrThrow({
    where: { reference, merchantId: shop },
  });
  if (
    !order.paymentSession ||
    !["paid", "refund_pending"].includes(order.payment)
  )
    throw Error("No refundable card payment.");
  const stripe = stripeClient(),
    session = await stripe.checkout.sessions.retrieve(order.paymentSession);
  if (
    typeof session.payment_intent !== "string" ||
    session.payment_status !== "paid" ||
    session.amount_total !== order.totalCents
  )
    throw Error("Payment needs reconciliation.");
  await prisma.shopOrder.updateMany({
    where: { reference, merchantId: shop, payment: "paid" },
    data: { payment: "refund_pending" },
  });
  const refund = await stripe.refunds.create(
    {
      payment_intent: session.payment_intent,
      metadata: { shopReference: reference },
    },
    { idempotencyKey: "ie-shop-refund-" + reference },
  );
  if (refund.status === "succeeded")
    await prisma.shopOrder.updateMany({
      where: { reference, merchantId: shop, payment: "refund_pending" },
      data: { payment: "refunded" },
    });
}
