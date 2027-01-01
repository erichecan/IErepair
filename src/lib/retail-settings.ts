import { prisma } from "./prisma";
import { getSiteContent } from "./site-content";
export const defaults = {
  banner: "Reserve online and collect from your local shop",
  company: "TICTECH",
  cro: "",
  support: "",
  whatsapp: "",
  returnsDays: 15,
  warrantyMonths: 18,
  repairMonths: 6,
  standard: 499,
  express: 999,
  freeAt: 20000,
  studentPhone: 2000,
  studentRepair: 1000,
  studentPercent: 10,
  giftAt: 17000,
  code: "",
  discountPercent: 0,
  campaign: "",
  ends: "",
  featuredSku: "",
  giftActive: false,
  clubActive: false,
  policiesApproved: false,
  variants: [] as {
    sku: string;
    family: string;
    colour: string;
    storage: string;
    condition: string;
    battery: number | null;
    warranty: number | null;
    contents: string;
    specs: string;
  }[],
  tradeRates: [] as { model: string; storage: string; excellent: number }[],
  posts: [] as { slug: string; title: string; body: string; sku: string }[],
};
export type RetailSettings = typeof defaults;
export async function settings(): Promise<RetailSettings> {
  const row = await prisma.retailSetting.findUnique({
    where: { key: "storefront" },
  });
  const value = { ...defaults, ...((row?.value as Partial<RetailSettings>) || {}) };
  const announcement = await getSiteContent<string>("home.announcement");
  return { ...value, banner: announcement === undefined ? value.banner : announcement };
}
export function validateSettings(v: RetailSettings) {
  for (const [key, base] of Object.entries(defaults)) {
    const val = v[key as keyof RetailSettings];
    if (
      typeof val !== typeof base ||
      (typeof base === "number" &&
        (!Number.isSafeInteger(val) ||
          Number(val) < 0 ||
          Number(val) > 10000000))
    )
      throw Error("Invalid setting: " + key);
  }
  if (
    v.discountPercent > 100 ||
    v.studentPercent > 100 ||
    (v.whatsapp && !/^\d{7,15}$/.test(v.whatsapp)) ||
    (v.ends && !Number.isFinite(Date.parse(v.ends)))
  )
    throw Error("Check percentage, WhatsApp or campaign date.");
  if (
    !Array.isArray(v.tradeRates) ||
    v.tradeRates.some(
      (r) =>
        !r.model ||
        !r.storage ||
        !Number.isSafeInteger(r.excellent) ||
        r.excellent < 0,
    )
  )
    throw Error("Check trade-in rows.");
  if (
    !Array.isArray(v.variants) ||
    v.variants.some(
      (p) =>
        typeof p.sku !== "string" ||
        typeof p.family !== "string" ||
        (p.battery != null &&
          (!Number.isInteger(p.battery) || p.battery < 0 || p.battery > 100)),
    )
  )
    throw Error("Check variant rows.");
  if (
    !Array.isArray(v.posts) ||
    v.posts.some((p) => !p.title || !p.body || !/^[-a-z0-9]+$/.test(p.slug))
  )
    throw Error("Check article rows.");
}
