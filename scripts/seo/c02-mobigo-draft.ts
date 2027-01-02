import { mkdir, readFile, writeFile } from "node:fs/promises";

function parseCsvLine(line: string) {
  const values: string[] = []; let value = ""; let quoted = false;
  for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"' && quoted && line[i + 1] === '"') { value += '"'; i++; } else if (c === '"') quoted = !quoted; else if (c === "," && !quoted) { values.push(value); value = ""; } else value += c; }
  values.push(value); return values;
}
const esc = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
const inventoryPath = process.argv[2] ?? "artifacts/seo/p00-prod-2027-01-02/database-inventory.json";
const imageMapPath = process.argv[3] ?? "mobigo-container-items-images.csv";
const output = process.argv[4] ?? "artifacts/seo/c02-mobigo-draft";

async function main() {
  const inventory = JSON.parse(await readFile(inventoryPath, "utf8")) as { products: Array<{ sku: string | null }> };
  const lines = (await readFile(imageMapPath, "utf8")).trim().split(/\r?\n/);
  const known = new Set(inventory.products.map((p) => p.sku).filter((sku): sku is string => Boolean(sku)));
  const bySku = new Map<string, string>();
  for (const line of lines.slice(1)) { const [sku, imageUrl] = parseCsvLine(line); if (sku && imageUrl && !bySku.has(sku)) bySku.set(sku, imageUrl); }
  const selected = [...bySku.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(0, 250).map(([sku, imageUrl], index) => ({ batch: "mobigo-intake-v1", sequence: index + 1, sku, imageUrl, alreadyInDatabase: known.has(sku), supplierName: "MISSING", category: "MISSING", verifiedSpecs: "MISSING", wholesalePrice: "MISSING", verifiedStock: "MISSING", decision: "hold-no-product-write" }));
  await mkdir(output, { recursive: true });
  const keys = Object.keys(selected[0] ?? {});
  await writeFile(`${output}/draft-intake-250.csv`, [keys.join(","), ...selected.map((row) => keys.map((key) => esc((row as Record<string, unknown>)[key])).join(","))].join("\n") + "\n");
  const summary = { sourceFile: imageMapPath, sourceSkuRows: bySku.size, selectedCandidateRows: selected.length, matchedExistingSkuRows: selected.filter((row) => row.alreadyInDatabase).length, newSkuCandidates: selected.filter((row) => !row.alreadyInDatabase).length, createdInDatabase: 0, published: 0, qualification: "blocked", blockers: ["No authorized full Mobigo export with supplier names, categories, verified specs, wholesale prices and current stock was found.", "Image URL map alone is insufficient to create a product record or SEO page."], rerunSafe: true };
  await writeFile(`${output}/summary.json`, JSON.stringify(summary, null, 2) + "\n");
  console.log(JSON.stringify(summary));
}
main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Draft intake failed"); process.exitCode = 1; });
