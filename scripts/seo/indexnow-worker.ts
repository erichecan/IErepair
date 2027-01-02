import "dotenv/config";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { siteOrigin } from "../../src/lib/seo/origin";

async function main() {
  if (process.env.INDEXNOW_ENABLED !== "true" || process.env.SEO_INDEXING_ENABLED !== "true") {
    console.log(JSON.stringify({ sent: 0, skipped: true, reason: "INDEXNOW_ENABLED and SEO_INDEXING_ENABLED must both be true" }));
    return;
  }
  const { prisma } = await import("../../src/lib/prisma");
  try {
  const key = process.env.INDEXNOW_KEY?.trim();
  const keyLocation = process.env.INDEXNOW_KEY_LOCATION?.trim();
  const origin = siteOrigin();
  if (!origin || !key || !keyLocation) throw new Error("SITE_URL, INDEXNOW_KEY and INDEXNOW_KEY_LOCATION are required");
  const keyUrl = new URL(keyLocation);
  if (keyUrl.protocol !== "https:" || !keyUrl.pathname.includes(key)) throw new Error("INDEXNOW_KEY_LOCATION must be an HTTPS URL containing the configured key filename");
  const due = await prisma.seoOutbox.findMany({ where: { sentAt: null, nextAttemptAt: { lte: new Date() } }, orderBy: { nextAttemptAt: "asc" }, take: 100, select: { eventKey: true, path: true, attempts: true } });
  const urls = [...new Set(due.map((row) => new URL(row.path, origin).href))];
  if (!urls.length) { console.log(JSON.stringify({ sent: 0, skipped: false })); return; }
  let errorMessage: string | null = null;
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: new URL(origin).host, key, keyLocation, urlList: urls }) });
    if (!response.ok) throw new Error(`IndexNow returned HTTP ${response.status}`);
    await prisma.seoOutbox.updateMany({ where: { eventKey: { in: due.map((row) => row.eventKey) }, sentAt: null }, data: { sentAt: new Date(), lastError: null } });
    console.log(JSON.stringify({ sent: urls.length, events: due.length, status: response.status }));
    return;
  } catch (error) { errorMessage = error instanceof Error ? error.message.slice(0, 500) : "IndexNow request failed"; }
  for (const row of due) {
    const attempts = row.attempts + 1;
    const delayMinutes = Math.min(24 * 60, 2 ** Math.min(attempts, 10));
    await prisma.seoOutbox.update({ where: { eventKey: row.eventKey }, data: { attempts, nextAttemptAt: new Date(Date.now() + delayMinutes * 60_000), lastError: errorMessage } });
  }
  throw new Error(`IndexNow batch failed; ${due.length} event(s) scheduled for retry: ${errorMessage}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "IndexNow worker failed"); process.exitCode = 1; });
