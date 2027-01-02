import { chromium } from "playwright";

async function main() {
  const base = process.env.R01_CHECK_ORIGIN ?? "http://localhost:3490";
  const browser = await chromium.launch({ headless: true });
  try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const detailPath = process.env.R01_DETAIL_PATH ?? "/repairs/models/google/google-pixel-6-2897/screen-replacement-18643";
  const detailResponse = await page.goto(new URL(detailPath, base).href, { waitUntil: "networkidle" });
  if (!detailResponse?.ok()) throw new Error(`Repair detail returned ${detailResponse?.status()}`);
  const bookingLink = page.locator('a[href*="mode=in_store"][href*="repairServiceId="][href*="merchantId="]').first();
  const href = await bookingLink.getAttribute("href");
  if (!href) throw new Error("Repair detail did not render a preselected in-store booking link");
  const query = new URL(href, base).searchParams;
  const serviceId = query.get("repairServiceId");
  const merchantId = query.get("merchantId");
  if (query.get("mode") !== "in_store" || !serviceId || !merchantId) throw new Error(`Invalid booking query ${href}`);
  await bookingLink.click();
  await page.waitForURL((url) => url.pathname === "/repair/booking" && url.searchParams.get("repairServiceId") === serviceId && url.searchParams.get("merchantId") === merchantId);
  await page.waitForFunction(() => document.querySelectorAll(".repair-fault-card").length > 0, { timeout: 30000 });
  const selectedFaults = await page.locator(".repair-fault-card.selected").count();
  if (selectedFaults !== 1) throw new Error(`Expected one selected fault, got ${selectedFaults}`);
  await page.locator(".repair-flow-actions .repair-primary-action").click();
  await page.waitForFunction(() => document.querySelectorAll(".repair-shop-choice-grid button").length > 0, { timeout: 10000 });
  const selectedStore = await page.locator(".repair-shop-choice-grid button.selected").count();
  if (selectedStore !== 1) throw new Error(`Expected one selected store, got ${selectedStore}`);
  if (pageErrors.length) throw new Error(`Browser page errors: ${pageErrors.join(" | ")}`);
  const screenshot = process.env.R01_SCREENSHOT ?? "artifacts/seo/r01-booking-chain.png";
  await page.screenshot({ path: screenshot, fullPage: true });
  console.log(JSON.stringify({ detailPath, bookingUrl: page.url(), mode: query.get("mode"), repairServiceId: serviceId, merchantId, selectedFaults, selectedStore, pageErrors, screenshot }));
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "R01 browser check failed");
  process.exitCode = 1;
});
