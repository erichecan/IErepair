import { parsePublicPage, publicProducts, publicRepairs, publicStores } from "@/lib/public-catalog";
import { siteOrigin } from "@/lib/seo/origin";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path: string[] }> };
const md = (value: unknown) => String(value ?? "Ask in store").replace(/[\r\n]+/g, " ").replace(/[<>]/g, "");

export async function GET(_request: Request, context: Context) {
  const segments = (await context.params).path;
  const sourcePath = "/" + segments.join("/").replace(/\.md$/, "");
  const origin = siteOrigin();
  const canonical = origin ? new URL(sourcePath, origin).href : sourcePath;
  const headers = { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", Link: `<${canonical}>; rel="canonical"` };
  try {
    if (segments[0] === "repairs" && segments[1] === "models" && segments.length === 5) {
      const id = Number(segments[4].replace(/\.md$/, "").match(/-(\d+)$/)?.[1]);
      if (!Number.isSafeInteger(id) || id < 1) return new Response("Not found\n", { status: 404, headers });
      const url = new URL("https://local.invalid/api/public/repairs"); url.searchParams.set("serviceId", String(id)); url.searchParams.set("limit", "1");
      const page = parsePublicPage(url); if (page instanceof Response) return new Response("Not found\n", { status: 404, headers });
      const data = await (await publicRepairs(url, page)).json(); const item = data.items?.[0];
      if (!item || item.url !== canonical) return new Response("Not found\n", { status: 404, headers });
      const text = [`# ${item.brand} ${item.model}: ${item.fault}`, "", `Listed price and store availability for this repair are below. Duration and warranty are not verified in the source data.`, "", ...item.offers.map((offer: any) => `- ${md(offer.store)}: EUR ${(offer.priceCents / 100).toFixed(2)} · [Book / confirm](${offer.bookingUrl})`), "", `Repair service ID: ${item.serviceId}`, `Last updated: ${item.updatedAt}`, `Canonical: ${canonical}`].join("\n");
      return new Response(text + "\n", { headers });
    }
    if (segments[0] === "accessories" && segments.length === 2) {
      const sku = decodeURIComponent(segments[1].replace(/\.md$/, "")); const url = new URL("https://local.invalid/api/public/products"); url.searchParams.set("sku", sku); url.searchParams.set("limit", "1");
      const page = parsePublicPage(url); if (page instanceof Response) return new Response("Not found\n", { status: 404, headers });
      const data = await (await publicProducts(url, page)).json(); const item = data.items?.[0];
      if (!item || item.url !== canonical) return new Response("Not found\n", { status: 404, headers });
      const text = [`# ${md(item.name)}`, "", `Category: ${md(item.category)}`, `SKU: ${md(item.sku)}`, "", "## Listed offers", ...item.offers.map((offer: any) => `- ${md(offer.store)}: EUR ${(offer.priceCents / 100).toFixed(2)} · availability ${md(offer.availability)}`), "", "Compatibility and product specifications have not been verified in the public source data.", `Canonical: ${canonical}`].join("\n");
      return new Response(text + "\n", { headers });
    }
    if (segments[0] === "stores" && segments.length === 2 && /^\d+$/.test(segments[1].replace(/\.md$/, ""))) {
      const url = new URL("https://local.invalid/api/public/stores"); url.searchParams.set("storeId", segments[1].replace(/\.md$/, "")); url.searchParams.set("limit", "1");
      const page = parsePublicPage(url); if (page instanceof Response) return new Response("Not found\n", { status: 404, headers });
      const data = await (await publicStores(url, page)).json(); const store = data.items?.[0];
      if (!store || store.url !== canonical) return new Response("Not found\n", { status: 404, headers });
      const hours = store.hours.map((h: any) => `- Day ${h.dayOfWeek}: ${h.closed ? "Closed" : `${md(h.open)}–${md(h.close)}`}`).join("\n");
      const text = [`# ${md(store.name)}`, "", md(store.address), md(store.eircode), `Phone: ${md(store.phone)}`, `Timezone: ${store.timezone}`, "", "## Published hours", hours, `Map: ${md(store.mapUrl)}`, `Canonical: ${canonical}`].join("\n");
      return new Response(text + "\n", { headers });
    }
    if (segments.length === 1 && segments[0] === "index.md") return new Response(`# IERepair\n\nPublic Dublin repair offers, product listings and store details.\n\n- [Repairs](${origin ?? ""}/repairs)\n- [Products](${origin ?? ""}/accessories)\n- [Stores](${origin ?? ""}/stores)\n- [Public API catalog](${origin ?? ""}/.well-known/api-catalog)\n`, { headers });
    return new Response("Not found\n", { status: 404, headers });
  } catch { return new Response("Catalog temporarily unavailable\n", { status: 503, headers }); }
}
