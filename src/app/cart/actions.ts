"use server";
import { startPayment } from "@/lib/shop-payment";
import { sendNotice } from "@/lib/order-notice";
import { reserve, type PickLine } from "@/lib/order-logic";
export async function checkout(
  reference: string,
  shop: number,
  name: string,
  email: string,
  lines: PickLine[],
  address = "",
  method = "collect",
  benefit = "",
  online = false,
  expectedCents?: number,
) {
  try {
    await reserve(
      reference,
      shop,
      name.trim(),
      email.trim().toLowerCase(),
      lines,
      address.trim(),
      method,
      benefit,
      expectedCents,
    );
    await sendNotice(reference, "requested").catch(() => {});
    const paymentUrl =
      online && process.env.SITE_URL && process.env.STRIPE_WEBHOOK_SECRET
        ? await startPayment(reference).catch(() => null)
        : null;
    return { reference, paymentUrl };
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    return {
      error: [
        "Promotion unavailable.",
        "Check your delivery address.",
        "Check your contact details.",
        "Check your basket.",
        "Start a new order.",
        "Price or availability changed. Refresh the basket.",
      ].includes(message)
        ? message
        : "Could not confirm this reservation. Please try again.",
    };
  }
}
