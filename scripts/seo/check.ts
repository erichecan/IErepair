export {};

const expectedSections = ["repairs", "products", "stores", "pages"];
const rawOrigin = process.env.SEO_CHECK_ORIGIN;
if (!rawOrigin) throw new Error("Set SEO_CHECK_ORIGIN to the deployed test origin");
const origin = new URL(rawOrigin).origin;
const canonicalOrigin = new URL(process.env.SEO_CHECK_CANONICAL_ORIGIN || origin).origin;
const blocked = process.argv.includes("--blocked");

async function request(path: string) {
  return fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(15000) });
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function readLocations(xml: string) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
    match[1].replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">")
      .replaceAll("&quot;", '"').replaceAll("&apos;", "'"),
  );
}

async function main() {
  const robots = await request("/robots.txt");
  check(robots.ok, `robots.txt HTTP ${robots.status}`);
  const rules = await robots.text();
  const index = await request("/sitemap.xml");
  if (blocked) {
    check(/Disallow:\s*\/\s*$/m.test(rules) && !/Sitemap:/i.test(rules), "Preview robots must block crawling");
    check(index.status === 404, "Preview must suppress the sitemap index");
    console.log("Preview discovery checks passed");
    return;
  }

  check(/Disallow:\s*\/account(?:\/|\s*$)/m.test(rules), "Account routes must be blocked");
  check(/Disallow:\s*\/api\/agent\//m.test(rules), "Agent API must be blocked");
  check(/User-agent:\s*OAI-SearchBot[\s\S]*?Allow:\s*\//i.test(rules), "AI search crawler must be allowed");
  check(/User-agent:\s*GPTBot[\s\S]*?Disallow:\s*\//i.test(rules), "AI training crawler policy must be explicit");
  check(rules.includes("Sitemap: " + canonicalOrigin + "/sitemap.xml"), "Missing sitemap declaration");
  check(index.ok && index.headers.get("content-type")?.includes("xml"), "Invalid sitemap index response");
  const shards = readLocations(await index.text());
  const expected = expectedSections.map((section) => canonicalOrigin + "/sitemaps/" + section + ".xml");
  check(shards.length === expected.length && expected.every((url) => shards.includes(url)), "Unexpected sitemap shards");

  const seen = new Set<string>();
  for (const shard of shards) {
    const response = await request(new URL(shard).pathname);
    check(response.ok && response.headers.get("content-type")?.includes("xml"), `Invalid shard ${shard}`);
    for (const loc of readLocations(await response.text())) {
      const url = new URL(loc);
      check(url.origin === canonicalOrigin && !url.search && !url.hash && !seen.has(loc), `Invalid or duplicate URL ${loc}`);
      check(url.pathname !== "/search" && url.pathname !== "/repair/book", `Excluded URL ${loc}`);
      seen.add(loc);
    }
  }
  for (const file of ["/llms.txt", "/llms-full.txt"]) {
    const response = await request(file);
    const text = await response.text();
    check(response.ok && text.startsWith("# IERepair"), `Invalid file ${file}`);
    check(text.includes("/openapi.json") && text.includes("/mcp"), `Agent discovery links missing from ${file}`);
  }
  const openapi = await request("/openapi.json");
  check(openapi.ok && (await openapi.json()).openapi === "3.1.0", "Invalid OpenAPI document");
  for (const file of ["/.well-known/api-catalog", "/.well-known/mcp/server-card.json", "/agent-skills/index.json"]) {
    const response = await request(file);
    check(response.ok && response.headers.get("content-type")?.includes("json"), `Invalid agent discovery file ${file}`);
  }
  const mcp = await request("/mcp");
  check(mcp.status === 405 || mcp.status === 404, "MCP endpoint unexpectedly accepts non-POST requests");
  const privateRoute = await request("/api/agent/catalog/products");
  check(privateRoute.status === 401, "Private Agent API must keep authentication enabled");
  console.log(JSON.stringify({ shards: shards.length, uniqueUrls: seen.size, discoveryFiles: 2 }));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "SEO checks failed");
  process.exitCode = 1;
});
