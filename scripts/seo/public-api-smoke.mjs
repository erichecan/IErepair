const origin = process.env.SEO_SMOKE_ORIGIN;
if (!origin) throw new Error("Set SEO_SMOKE_ORIGIN to the local or deployed application origin");
const base = new URL(origin).origin;
async function json(path, init) {
  const response = await fetch(new URL(path, base), init);
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { throw new Error(`${path} returned non-JSON HTTP ${response.status}`); }
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}: ${JSON.stringify(body.error ?? body)}`);
  return body;
}
function assert(value, message) { if (!value) throw new Error(message); }

const report = { origin: base, checkedAt: new Date().toISOString(), discovery: {}, publicApi: {}, mcp: {} };
const openapi = await json("/openapi.json");
assert(openapi.openapi === "3.1.0", "OpenAPI version mismatch");
for (const path of ["/.well-known/api-catalog", "/.well-known/mcp/server-card.json", "/agent-skills/index.json"]) report.discovery[path] = (await json(path)).version;
const repair = (await json("/api/public/repairs?limit=1")).items?.[0];
const product = (await json("/api/public/products?limit=1")).items?.[0];
const store = (await json("/api/public/stores?limit=1")).items?.[0];
assert(repair && Number.isInteger(repair.serviceId) && repair.offers.length && Number.isInteger(repair.offers[0].priceCents), "Repair response is missing required public fields");
assert(!("wholesalePrice" in product) && product.compatibilityStatus === "unverified", "Product response leaked internal price or asserted unverified compatibility");
assert(store && Number.isInteger(store.id) && Array.isArray(store.hours), "Store response is missing required public fields");
report.publicApi = { repairServiceId: repair.serviceId, offers: repair.offers.length, productSku: product.sku, compatibilityStatus: product.compatibilityStatus, storeId: store.id, storeHoursRows: store.hours.length };
for (const item of [repair, product, store]) {
  const path = new URL(item.url, base).pathname;
  const response = await fetch(new URL(`/markdown${path}.md`, base));
  const text = await response.text();
  assert(response.ok && response.headers.get("content-type")?.includes("text/markdown") && response.headers.get("x-robots-tag") === "noindex", `Markdown output failed for ${path}`);
  assert(text.includes("Canonical:"), `Markdown output is missing canonical source for ${path}`);
}
report.markdown = "repair/product/store passed; canonical Link and noindex checked";
for (const name of ["search_repairs", "search_products", "list_stores"]) {
  const response = await json("/mcp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: name, method: "tools/call", params: { name, arguments: { limit: 1 } } }) });
  assert(response.result?.structuredContent?.items?.length === 1, `MCP tool ${name} returned no result`);
  report.mcp[name] = "passed";
}
console.log(JSON.stringify(report, null, 2));
