import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

const limit = Number(process.env.SEO_R03_LIMIT || 50);
const outputDirectory = process.env.SEO_R03_OUTPUT || "artifacts/seo/r03-first-batch";

async function main() {
  const { prisma } = await import("../../src/lib/prisma");
  const { legacyRepairSlug, repairPath } = await import("../../src/lib/seo/registry");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new Error("R03 limit must be 1–100");
  const services = await prisma.repairService.findMany({
    where: { isActive: true, deviceModel: { isActive: true }, merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
    select: {
      id: true,
      updatedAt: true,
      deviceModel: { select: { id: true, name: true, brand: { select: { name: true, slug: true } } } },
      repairType: { select: { nameEn: true } },
      merchantServices: { where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } }, select: { id: true, merchantId: true, price: true, updatedAt: true, merchant: { select: { name: true, address: true } } }, orderBy: { merchantId: "asc" } },
    },
  });
  const candidates = services.filter((service) => service.merchantServices.length === 3).map((service) => {
    const modelPath = repairPath(service.deviceModel.brand.slug, service.deviceModel.name, service.repairType.nameEn, service.deviceModel.id, service.id).split("/").slice(0, -1).join("/");
    const path = repairPath(service.deviceModel.brand.slug, service.deviceModel.name, service.repairType.nameEn, service.deviceModel.id, service.id);
    const hash = createHash("sha256").update(`ierepair-r03-v1:${service.id}`).digest("hex");
    return { service, path, modelPath, hash, faultKey: service.repairType.nameEn.toLowerCase() };
  }).sort((a, b) => a.hash.localeCompare(b.hash));

  const chosen: typeof candidates = [];
  const brandCounts = new Map<string, number>();
  const faultCounts = new Map<string, number>();
  while (chosen.length < Math.min(limit, candidates.length)) {
    const remaining = candidates.filter((candidate) => !chosen.some((item) => item.service.id === candidate.service.id));
    remaining.sort((a, b) => {
      const aScore = (brandCounts.get(a.service.deviceModel.brand.name) ?? 0) + (faultCounts.get(a.faultKey) ?? 0);
      const bScore = (brandCounts.get(b.service.deviceModel.brand.name) ?? 0) + (faultCounts.get(b.faultKey) ?? 0);
      return aScore - bScore || a.hash.localeCompare(b.hash);
    });
    const next = remaining[0];
    if (!next) break;
    chosen.push(next);
    const brand = next.service.deviceModel.brand.name;
    brandCounts.set(brand, (brandCounts.get(brand) ?? 0) + 1);
    faultCounts.set(next.faultKey, (faultCounts.get(next.faultKey) ?? 0) + 1);
  }

  const header = ["serviceId", "brand", "model", "fault", "store1", "price1", "store2", "price2", "store3", "price3", "canonicalPath", "modelPath", "legacyPaths", "priceVerifiedBy", "priceVerifiedAt", "contentReviewer", "decision", "notes"];
  const quote = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const rows = chosen.map(({ service, path, modelPath }) => {
    const offers = [...service.merchantServices].sort((a, b) => a.merchantId - b.merchantId);
    const legacy = offers.map((offer) => "/repairs/" + legacyRepairSlug(service.deviceModel.name, service.repairType.nameEn, offer.merchant.name, offer.id)).join(" | ");
    return [service.id, service.deviceModel.brand.name, service.deviceModel.name, service.repairType.nameEn,
      offers[0]?.merchant.name, offers[0] ? Number(offers[0].price).toFixed(2) : "",
      offers[1]?.merchant.name, offers[1] ? Number(offers[1].price).toFixed(2) : "",
      offers[2]?.merchant.name, offers[2] ? Number(offers[2].price).toFixed(2) : "",
      path, modelPath, legacy, "", "", "", "pending", "Verify each listed amount with the shop. Review content and booking path before release.",
    ].map(quote).join(",");
  });
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(`${outputDirectory}/review.csv`, [header.map(quote).join(","), ...rows].join("\n") + "\n", { mode: 0o600 });
  await writeFile(`${outputDirectory}/selection.json`, JSON.stringify({ version: "r03-v1", generatedAt: new Date().toISOString(), requested: limit, selected: chosen.length, scope: "three currently quoted active stores", selectedIds: chosen.map((row) => row.service.id), storeIds: [...new Set(chosen.flatMap((row) => row.service.merchantServices.map((offer) => offer.merchantId)))].sort((a, b) => a - b), brandCoverage: Object.fromEntries(brandCounts), faultCoverage: Object.fromEntries(faultCounts), releaseEnabled: false }, null, 2) + "\n", { mode: 0o600 });
  console.log(JSON.stringify({ outputDirectory, selected: chosen.length, activeTripleStoreCandidates: candidates.length, stores: [...new Set(chosen.flatMap((row) => row.service.merchantServices.map((offer) => offer.merchantId)))].length }));
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "R03 batch selection failed");
  process.exitCode = 1;
});
