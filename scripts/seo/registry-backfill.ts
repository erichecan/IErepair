import { readFile } from "node:fs/promises";
import { legacyRepairSlug, productPath, registerCandidate, repairPath } from "../../src/lib/seo/registry";

type Inventory = {
  repairCoverage: Array<{
    serviceId: number;
    modelId: number;
    brandSlug: string;
    model: string;
    fault: string;
    prices: Array<{ offerId: number; storeId: number; storeName: string }>;
  }>;
  products: Array<{ id: number; sku: string | null; name: string; category: string }>;
};

async function main() {
  const [inventoryPath, ...flags] = process.argv.slice(2);
  if (!inventoryPath || flags.some((flag) => flag !== "--apply")) {
    throw new Error("Usage: tsx scripts/seo/registry-backfill.ts <database-inventory.json> [--apply]");
  }
  const inventory = JSON.parse(await readFile(inventoryPath, "utf8")) as Inventory;
  const repairs = inventory.repairCoverage.filter((row) => row.prices.length > 0).map((row) => ({
    kind: "repair" as const,
    sourceId: String(row.serviceId),
    path: repairPath(row.brandSlug, row.model, row.fault, row.modelId, row.serviceId),
    aliases: row.prices.map((offer) => ({
      oldPath: "/repairs/" + legacyRepairSlug(row.model, row.fault, offer.storeName, offer.offerId),
      legacyMerchantId: offer.storeId,
    })),
  }));
  const products = inventory.products.map((row) => ({
    kind: "product" as const,
    sourceId: String(row.id),
    path: productPath(row.category, row.name, row.id),
    aliases: [{ oldPath: "/accessories/" + encodeURIComponent(row.sku ?? `item-${row.id}`) }],
  }));
  const candidates = [...repairs, ...products];
  const paths = candidates.flatMap((row) => [row.path, ...row.aliases.map((alias) => alias.oldPath)]);
  if (new Set(paths).size !== paths.length) throw new Error("Duplicate paths in inventory");
  if (flags.includes("--apply")) {
    for (const candidate of candidates) await registerCandidate(candidate);
    console.log(JSON.stringify({ registered: candidates.length }));
  } else {
    console.log(JSON.stringify(candidates, null, 2));
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Backfill failed");
  process.exitCode = 1;
});
