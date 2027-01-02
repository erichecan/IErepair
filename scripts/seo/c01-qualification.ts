import { mkdir, readFile, writeFile } from "node:fs/promises";

type Product = { id: number; sku: string | null; name: string; category: string; imageCount: number; descriptionPresent: boolean; offerCount: number; availableOfferCount: number; updatedAt: string };
type Inventory = { products: Product[] };
const source = process.argv[2] ?? "artifacts/seo/p00-prod-2027-01-02/database-inventory.json";
const output = process.argv[3] ?? "artifacts/seo/c01-qualification";
const csv = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;

async function main() {
  const inventory = JSON.parse(await readFile(source, "utf8")) as Inventory;
  const rows = inventory.products.map((p) => {
    const image = p.imageCount > 0;
    const offer = p.offerCount > 0;
    const listedAvailable = p.availableOfferCount > 0;
    // Database inventory has no verified specification or compatibility fact evidence.
    const verifiedSpecs = false;
    const compatibleModelsVerified = false;
    const qualified = Boolean(p.sku && image && p.category && verifiedSpecs && offer && listedAvailable);
    return { ...p, verifiedSpecs, compatibleModelsVerified, qualified, decision: qualified ? "eligible-for-human-review" : "hold-missing-verified-specs", imageReachability: "not-checked", stockFreshness: "not-verified" };
  });
  await mkdir(output, { recursive: true });
  const headers = Object.keys(rows[0] ?? {});
  await writeFile(`${output}/qualification.csv`, [headers.join(","), ...rows.map((row) => headers.map((key) => csv((row as Record<string, unknown>)[key])).join(","))].join("\n") + "\n");
  const summary = { source, total: rows.length, imageRows: rows.filter((r) => r.imageCount > 0).length, skuRows: rows.filter((r) => r.sku).length, activeOfferRows: rows.filter((r) => r.offerCount > 0).length, listedAvailableRows: rows.filter((r) => r.availableOfferCount > 0).length, verifiedSpecRows: 0, verifiedCompatibilityRows: 0, eligible: rows.filter((r) => r.qualified).length, held: rows.filter((r) => !r.qualified).length, imageReachabilityChecked: 0, stockFreshnessVerified: 0, publication: "closed", note: "Product specification and compatibility evidence was not present in the baseline extract; descriptions and SKU names are not treated as verified specifications." };
  await writeFile(`${output}/summary.json`, JSON.stringify(summary, null, 2) + "\n");
  console.log(JSON.stringify(summary));
}
main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Qualification failed"); process.exitCode = 1; });
