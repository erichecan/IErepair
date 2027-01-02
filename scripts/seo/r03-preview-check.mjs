import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.R03_CHECK_ORIGIN ?? "http://localhost:3490";
const ids = JSON.parse(await (await import("node:fs/promises")).readFile("artifacts/seo/r03-first-batch/selection.json", "utf8")).selectedIds;
const results = [];
await mkdir("artifacts/seo", { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const index = await page.goto(new URL("/repairs/preview", base).href, { waitUntil: "networkidle" });
  if (!index?.ok()) throw new Error(`Preview index returned ${index?.status()}`);
  const indexLinks = await page.locator('a[href^="/repairs/models/"]').evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  for (const serviceId of ids) {
    const apiResponse = await fetch(new URL(`/api/public/repairs?serviceId=${serviceId}&limit=1`, base));
    if (!apiResponse.ok) throw new Error(`service ${serviceId}: public API returned ${apiResponse.status}`);
    const api = await apiResponse.json();
    const item = api.items?.[0];
    if (!item || item.serviceId !== serviceId || item.offers.length !== 3) throw new Error(`service ${serviceId}: expected one service with three offers`);
    if (!indexLinks.includes(new URL(item.url).pathname)) throw new Error(`service ${serviceId}: missing from preview list`);
    const detail = await fetch(item.url);
    if (!detail.ok) throw new Error(`service ${serviceId}: detail returned ${detail.status}`);
    const html = await detail.text();
    for (const offer of item.offers) {
      const price = `€${(offer.priceCents / 100).toFixed(2)}`;
      if (!html.includes(price) || !html.includes(offer.store)) throw new Error(`service ${serviceId}: rendered quote does not match API offer ${offer.store} ${price}`);
      const booking = new URL(offer.bookingUrl);
      if (booking.searchParams.get("mode") !== "in_store" || booking.searchParams.get("repairServiceId") !== String(serviceId) || booking.searchParams.get("merchantId") !== String(offer.storeId)) throw new Error(`service ${serviceId}: invalid booking selection for ${offer.store}`);
    }
    results.push({ serviceId, path: new URL(item.url).pathname, offers: item.offers.map(({ store, storeId, priceCents }) => ({ store, storeId, priceCents })), pricesMatch: true, bookingLinksChecked: item.offers.length });
  }
  await page.screenshot({ path: "artifacts/seo/r03-preview-list.png", fullPage: true });
  const first = results[0];
  await page.goto(new URL(first.path, base).href, { waitUntil: "networkidle" });
  await page.screenshot({ path: "artifacts/seo/r03-preview-detail.png", fullPage: true });
  const report = { checked: results.length, previewLinks: indexLinks.length, allThreeStorePricesMatchPublicApi: true, allBookingLinksCarryServiceAndStoreIds: true, screenshots: ["artifacts/seo/r03-preview-list.png", "artifacts/seo/r03-preview-detail.png"], results };
  await writeFile("artifacts/seo/r03-preview-check.json", JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ ...report, results: `${results.length} page records` }));
} finally { await browser.close(); }
