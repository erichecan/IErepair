const origin = process.env.SEO_CHECK_ORIGIN;
const mode = process.env.SEO_CHECK_MODE;
const canonical = process.env.SEO_CHECK_CANONICAL_ORIGIN || origin;
if (!origin || !["blocked", "public"].includes(mode)) throw new Error("Set SEO_CHECK_ORIGIN and SEO_CHECK_MODE=blocked|public");
const request = (path) => fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
const robots = await request("/robots.txt");
if (!robots.ok) throw new Error(`robots.txt returned HTTP ${robots.status}`);
const rules = await robots.text();
const sitemap = await request("/sitemap.xml");
if (mode === "blocked") {
  if (!/^\s*Disallow:\s*\/\s*$/m.test(rules) || /Sitemap:/i.test(rules)) throw new Error("Blocked mode must disallow crawling and omit sitemap");
  if (sitemap.status !== 404) throw new Error(`Blocked mode sitemap must return 404, got ${sitemap.status}`);
  console.log(JSON.stringify({ mode, robots: robots.status, sitemap: sitemap.status, passed: true }));
} else {
  if (!rules.includes(`Sitemap: ${new URL("/sitemap.xml", canonical).href}`)) throw new Error("robots.txt sitemap does not match canonical SITE_URL");
  if (!sitemap.ok || !sitemap.headers.get("content-type")?.includes("xml")) throw new Error(`Public sitemap returned HTTP ${sitemap.status}`);
  console.log(JSON.stringify({ mode, robots: robots.status, sitemap: sitemap.status, canonical: new URL("/sitemap.xml", canonical).href, passed: true }));
}
