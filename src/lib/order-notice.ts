import { prisma } from "./prisma";
export async function sendNotice(reference: string, stage: string) {
  if (
    !process.env.RESEND_API_KEY ||
    !process.env.ORDER_EMAIL_FROM ||
    !process.env.SITE_URL
  )
    return;
  const notice = await prisma.orderNotice.findUnique({
    where: { reference_stage: { reference, stage } },
  });
  if (!notice || notice.sentAt) return;
  const order = await prisma.shopOrder.findUniqueOrThrow({
    where: { reference },
    select: { email: true, merchant: { select: { name: true } } },
  });
  const tracking = new URL("/order", process.env.SITE_URL);
  tracking.searchParams.set("ref", reference);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(5000),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Idempotency-Key": "order-" + reference + "-" + stage,
    },
    body: JSON.stringify({
      from: process.env.ORDER_EMAIL_FROM,
      to: order.email,
      subject: "TICTECH order · " + stage,
      text: `Your order with ${order.merchant.name} is ${stage}. Reference: ${reference}. Track it at ${tracking.href}`,
    }),
  });
  if (response.ok)
    await prisma.orderNotice.update({
      where: { id: notice.id },
      data: { sentAt: new Date() },
    });
}
