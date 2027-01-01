import { stripeClient } from "@/lib/shop-payment";
import { prisma } from "@/lib/prisma";
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Unconfigured", { status: 503 });
  let event;
  try {
    event = stripeClient().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") || "",
      secret,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.expired"
  ) {
    const s = event.data.object;
    if (!s.client_reference_id) return new Response("Ignored");
    const paid =
      event.type === "checkout.session.completed" &&
      s.payment_status === "paid";
    if (paid || event.type === "checkout.session.expired") {
      const result = await prisma.shopOrder.updateMany({
        where: {
          reference: s.client_reference_id,
          payment: "pending",
          paymentSession: s.id,
          totalCents: s.amount_total ?? -1,
        },
        data: { payment: paid ? "paid" : "unpaid" },
      });
      if (!result.count) {
        const order = await prisma.shopOrder.findUnique({
          where: { reference: s.client_reference_id },
        });
        if (order?.payment === "pending" && !order.paymentSession)
          return new Response("Retry", { status: 503 });
      }
    }
  }
  if(event.type==="refund.updated"||event.type==="refund.created"){
    const r=event.data.object,reference=r.metadata?.shopReference;
    if(reference && (r.status==="succeeded"||r.status==="failed")){
      await prisma.shopOrder.updateMany({where:{reference,payment:"refund_pending",totalCents:r.amount},data:{payment:r.status==="succeeded"?"refunded":"paid"}});
    }
  }
  return new Response("OK");
}
