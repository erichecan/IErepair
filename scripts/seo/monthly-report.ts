import { mkdir, readFile, writeFile } from "node:fs/promises";
const input = process.argv[2] ?? "artifacts/seo/p00-prod-2027-01-02/database-inventory.json";
const output = process.argv[3] ?? "artifacts/seo/m01-monthly";
async function main() {
  const baseline = JSON.parse(await readFile(input, "utf8")) as { counts: Record<string, number> };
  await mkdir(output, { recursive: true });
  const report = {
    period: null, generatedAt: new Date().toISOString(), inputs: { productionInventory: input, searchConsole: "unavailable (403 in recorded access attempt)", analytics: "not connected", aiCitationObservations: "template only; no observation recorded", publicLaunchDate: "not established" },
    inventory: { activeRepairServices: baseline.counts.activeRepairServices, activeOffers: baseline.counts.activeOffers, activeProducts: baseline.counts.activeProducts, liveSeoPages: "unknown; production SeoPage table absent" },
    metrics: { gscImpressions: "unavailable", gscClicks: "unavailable", indexedChecked: "unavailable", indexCoverage: "unavailable", exposurePageShare: "not evaluable; no released batch with a 28-day window", localPackAppearances: "not observed", aiCitations: "not observed", bookingConversion: "not connected", thinPageRate: "not evaluated" },
    pruning: { candidates: [], evaluated: 0, reason: "90-day zero-impression review requires publishedAt plus Search Console page observations; neither source is available." },
    nextBatchDecision: "HOLD", decisionReasons: ["No production SEO batch release timestamp is available.", "Search Console permission returned 403.", "R03 50-row candidate batch remains unpublished pending store price and content checks."],
    nextActions: ["Grant Search Console read access and export page-level 28/90-day performance.", "Record the approved production release timestamp and batch revision.", "Connect consent-compatible booking and product conversion events.", "Record the fixed 20-question AI observation set monthly; unobserved is not zero."]
  };
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2) + "\n");
  const markdown = `# M01 SEO/GEO monthly report\n\nGenerated: ${report.generatedAt}\n\n**Decision: HOLD.** No source supports an indexed-page, exposure, conversion, or zero-impression count. Search Console access is recorded as unavailable (403), and no production SEO release date is established.\n\n## Verified inventory snapshot\n\n- Active repair services: ${baseline.counts.activeRepairServices}\n- Active repair offers: ${baseline.counts.activeOffers}\n- Active products: ${baseline.counts.activeProducts}\n\n## Not evaluated\n\nSearch Console metrics, 28-day exposure share, 90-day pruning, local pack appearances, AI citations, and booking conversion. See report.json for source and next-action detail.\n`;
  await writeFile(`${output}/report.md`, markdown);
  await writeFile(`${output}/pruning-queue.csv`, "url,publishedAt,windowDays,impressions,action,status,reason\n");
  console.log(JSON.stringify({ decision: report.nextBatchDecision, pruningCandidates: 0, metricsUnavailable: true, output }));
}
main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Monthly report failed"); process.exitCode = 1; });
