import { mkdir, readFile, writeFile } from "node:fs/promises";
type Offer = { storeId: number; storeName: string; price: number };
type Repair = { serviceId: number; model: string; fault: string; prices: Offer[] };
const input = process.argv[2] ?? "artifacts/seo/p00-prod-2027-01-02/database-inventory.json";
const output = process.argv[3] ?? "artifacts/seo/ai-samples";
const csv = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

async function main() {
  const data = JSON.parse(await readFile(input, "utf8")) as { repairCoverage: Repair[] };
  const repairs = data.repairCoverage.filter((r) => r.prices.length > 0).slice(0, 5);
  if (repairs.length < 5) throw new Error("Need five quoted repair combinations to create the fixed sample set");
  const areas = ["Dublin", "Sundrive", "Cabra", "Crumlin"];
  const questions = repairs.flatMap((repair, index) => areas.map((area, place) => ({ id: `q${String(index * 4 + place + 1).padStart(2, "0")}`, serviceId: repair.serviceId, model: repair.model, fault: repair.fault, area, question: `How much does ${repair.fault} for ${repair.model} cost in ${area}, and which shop lists a price?`, currentListedPrices: repair.prices.map((offer) => ({ storeId: offer.storeId, store: offer.storeName, euro: Number(offer.price.toFixed(2)) })) })));
  await mkdir(output, { recursive: true });
  await writeFile(`${output}/questions-v1.json`, JSON.stringify({ version: "questions-v1", createdAt: new Date().toISOString(), source: input, questions }, null, 2) + "\n");
  const fields = ["month", "platform", "questionId", "checkedAt", "mentioned", "directCitation", "sourceUrl", "answerAmountEur", "sourceListedAmountEur", "evidencePath", "missingReason"];
  const rows = ["ChatGPT", "Perplexity"].flatMap((platform) => questions.map((q) => ["", platform, q.id, "", "unobserved", "unobserved", "", "", q.currentListedPrices.map((p) => `${p.store}: EUR ${p.euro.toFixed(2)}`).join(" | "), "", "No observation recorded"]));
  await writeFile(`${output}/observation-template.csv`, [fields.join(","), ...rows.map((row) => row.map(csv).join(","))].join("\n") + "\n");
  console.log(JSON.stringify({ questions: questions.length, platforms: 2, observationRows: rows.length, observed: 0, output }));
}
main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Sample export failed"); process.exitCode = 1; });
