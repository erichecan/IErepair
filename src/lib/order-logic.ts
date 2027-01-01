import { settings } from "./retail-settings";
import { prisma } from "./prisma";
export type PickLine = { offer: number; qty: number; cents: number };
export type SavedLine = PickLine & { name: string };

export async function reserve(
  reference: string,
  shop: number,
  customer: string,
  email: string,
  lines: PickLine[],
  address = "",
  method = "collect",
  benefit = "",
  expectedCents?: number,
) {
  const config = await settings();
  if (
    !["collect", "standard", "express"].includes(method) ||
    (method !== "collect" &&
      (!process.env.STRIPE_SECRET_KEY ||
        !process.env.STRIPE_WEBHOOK_SECRET ||
        !process.env.SITE_URL ||
        address.length < 10 ||
        address.length > 500))
  )
    throw Error("Check your delivery address.");
  if (
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(reference) ||
    !Number.isSafeInteger(shop) ||
    shop < 1 ||
    !customer.trim() ||
    customer.length > 100 ||
    email.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(email)
  )
    throw Error("Check your contact details.");
  if (
    !Array.isArray(lines) ||
    !lines.length ||
    lines.length > 100 ||
    new Set(lines.map((l) => l.offer)).size !== lines.length ||
    lines.some(
      (l) =>
        !Number.isSafeInteger(l.offer) ||
        !Number.isInteger(l.qty) ||
        l.qty < 1 ||
        l.qty > 20 ||
        !Number.isSafeInteger(l.cents) ||
        l.cents < 1,
    )
  )
    throw Error("Check your basket.");
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${reference}))`;
    const existing = await tx.shopOrder.findUnique({ where: { reference } });
    if (existing) {
      if (existing.email !== email || existing.merchantId !== shop)
        throw Error("Start a new order.");
      return existing.reference;
    }
    const saved: SavedLine[] = [];
    let eligiblePhone = false;
    for (const line of [...lines].sort((a, b) => a.offer - b.offer)) {
      const where = {
        id: line.offer,
        merchantId: shop,
        isActive: true,
        merchant: { isActive: true },
        product: { isActive: true, status: "active" },
        price: line.cents / 100,
        available: { gte: line.qty },
      };
      const result = await tx.merchantProduct.updateMany({
        where,
        data: { available: { decrement: line.qty } },
      });
      if (result.count !== 1)
        throw Error("Price or availability changed. Refresh the basket.");
      const product = await tx.merchantProduct.findUniqueOrThrow({
        where: { id: line.offer },
        select: {
          product: {
            select: {
              name: true,
              nameEn: true,
              category: { select: { slug: true } },
            },
          },
        },
      });
      eligiblePhone ||=
        ["phones", "new-phones", "smartphones"].includes(
          product.product.category.slug,
        ) && line.cents >= config.giftAt;
      saved.push({
        ...line,
        name: product.product.nameEn || product.product.name,
      });
    }
    const subtotal = saved.reduce((sum, l) => sum + l.qty * l.cents, 0);
    const active = Date.parse(config.ends) > Date.now();
    const code = benefit && config.code && benefit === config.code && active;
    const gift =
      active &&
      config.giftActive &&
      eligiblePhone &&
      ["Protection", "Audio", "Power"].includes(benefit);
    if (benefit && !code && !gift) throw Error("Promotion unavailable.");
    const discountCents = code
      ? Math.round((subtotal * config.discountPercent) / 100)
      : 0;
    const deliveryCents =
      method === "express"
        ? config.express
        : method === "standard" && subtotal - discountCents < config.freeAt
          ? config.standard
          : 0;
    const totalCents = subtotal - discountCents + deliveryCents;
    if (expectedCents !== undefined && expectedCents !== totalCents)
      throw Error("Price or availability changed. Refresh the basket.");
    await tx.shopOrder.create({
      data: {
        reference,
        merchantId: shop,
        customer,
        email,
        lines: saved,
        totalCents,
        method,
        benefit: benefit || null,
        discountCents,
        deliveryAddress: method === "collect" ? null : address,
        deliveryCents,
      },
    });
    await tx.orderNotice.create({ data: { reference, stage: "requested" } });
    return reference;
  });
}

export async function changeOrder(
  shop: number,
  reference: string,
  next: string,
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.shopOrder.findFirstOrThrow({
      where: { reference, merchantId: shop },
    });
    if (
      ["pending", "refund_pending"].includes(order.payment) ||
      (order.payment === "paid" && next === "cancelled")
    )
      throw Error("Resolve payment before cancellation or handover.");
    if (
      order.deliveryAddress &&
      next === "collected" &&
      order.payment !== "paid"
    )
      throw Error("Payment required before dispatch");
    if (order.payment === "refunded" && next !== "cancelled")
      throw Error("Refunded order cannot be fulfilled.");
    const transitions: Record<string, string[]> = {
      requested: ["ready", "cancelled"],
      ready: ["collected", "cancelled"],
    };
    if (!transitions[order.status]?.includes(next)) return;
    const changed = await tx.shopOrder.updateMany({
      where: {
        reference,
        merchantId: shop,
        status: order.status,
        payment: order.payment,
      },
      data: {
        status: next,
        ...(next === "collected" && order.payment === "unpaid"
          ? { payment: "paid_in_store" }
          : {}),
      },
    });
    if (changed.count)
      await tx.orderNotice.create({ data: { reference, stage: next } });
    if (changed.count && next === "cancelled") {
      for (const l of order.lines as SavedLine[])
        await tx.merchantProduct.updateMany({
          where: { id: l.offer, merchantId: shop },
          data: { available: { increment: l.qty } },
        });
    }
  });
}
