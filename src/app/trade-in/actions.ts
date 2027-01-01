"use server";
import { redirect } from "next/navigation";
import { settings } from "@/lib/retail-settings";
import { prisma } from "@/lib/prisma";
export async function registerTrade(f: FormData) {
  const merchantId = Number(f.get("shop")),
    email = String(f.get("email")).trim(),
    condition = String(f.get("grade")),
    battery = Number(f.get("battery")),
    settlement = String(f.get("settlement"));
  const row = (await settings()).tradeRates.find(
    (r) => r.model + " · " + r.storage === f.get("device"),
  );
  if (
    !row ||
    !["Excellent", "Good", "Fair"].includes(condition) ||
    !Number.isInteger(battery) ||
    battery < 0 ||
    battery > 100 ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    email.length > 254 ||
    !["cash", "credit"].includes(settlement)
  )
    throw Error("Check valuation details.");
  await prisma.merchant.findFirstOrThrow({
    where: { id: merchantId, isActive: true },
    select: { id: true },
  });
  const estimateCents = Math.round(
    row.excellent *
      (condition === "Excellent" ? 1 : condition === "Good" ? 0.8 : 0.55) *
      (battery < 80 ? 0.85 : 1),
  );
  const reference = crypto.randomUUID();
  await prisma.tradeAssessment.create({
    data: {
      reference,
      merchantId,
      email,
      condition,
      battery,
      settlement,
      estimateCents,
      model: row.model,
      storage: row.storage,
      expiresAt: new Date(Date.now() + 7 * 86400000),
    },
  });
  redirect("/trade-in?reference=" + reference);
}
