import { mkdir, writeFile } from "node:fs/promises";
import { indexableOrigin } from "../../src/lib/seo/origin";
import { discoveryEntries, sections } from "../../src/lib/seo/discovery";

async function main() {
  const outputDirectory = process.env.SEO_BASELINE_DIR || "artifacts/seo/baseline";
  const origin = indexableOrigin();
  const timestamp = new Date().toISOString();
  const report = {
    generatedAt: timestamp,
    origin,
    indexingEnabled: Boolean(origin),
    sections: Object.fromEntries(await Promise.all(sections.map(async (section) => {
      const entries = await discoveryEntries(section);
      return [section, {
        count: entries.length,
        paths: entries.map((entry) => entry.path),
        oldestSourceUpdate: entries.flatMap((entry) => entry.updatedAt ? [entry.updatedAt.toISOString()] : []).sort()[0] ?? null,
      }];
    }))),
    metrics: { gscImpressions: null, gscClicks: null, indexedUrlCount: null, aiCitations: null },
    note: "Null metrics require authorized Search Console and citation-monitor data. This report records the site-side baseline only.",
  };
  await mkdir(outputDirectory, { recursive: true });
  const date = timestamp.slice(0, 10);
  await writeFile(`${outputDirectory}/${date}.json`, JSON.stringify(report, null, 2) + "\n");
  await writeFile(`${outputDirectory}/latest.json`, JSON.stringify(report, null, 2) + "\n");
    const sectionCounts = Object.fromEntries(await Promise.all(sections.map(async (section) => [section, (await discoveryEntries(section)).length])));
    console.log(JSON.stringify({ outputDirectory, origin, sections: sectionCounts }));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "SEO baseline failed");
  process.exitCode = 1;
});
