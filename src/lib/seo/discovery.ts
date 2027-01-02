import { guides } from "@/lib/buying-guides";
import { prisma } from "@/lib/prisma";
import { publishedRepairs } from "@/lib/published-repairs";
import { listRepairCatalogServices } from "@/lib/catalog/queries";
import { repairPath } from "@/lib/seo/registry";
import { settings } from "@/lib/retail-settings";
import { shopItems } from "@/lib/shop";
import { isStoreListingReady } from "@/lib/store-listing";

export const sections = ["repairs", "products", "stores", "pages"] as const;
export type Section = (typeof sections)[number];
export type DiscoveryEntry = { path: string; label: string; updatedAt?: Date; detail?: string };

export async function discoveryEntries(section: Section): Promise<DiscoveryEntry[]> {
  if (section === "repairs") {
    const legacy = (await publishedRepairs()).map((offer) => ({
      path: "/repairs/" + offer.slug,
      label: offer.title,
      updatedAt: offer.updatedAt,
      detail: `Listed price €${offer.price.toFixed(2)}`,
    }));
    const services = await listRepairCatalogServices();
    const models = new Map<string, DiscoveryEntry>();
    const detailPages = services.map((service) => {
      const brand = service.deviceModel.brand;
      const model = service.deviceModel;
      const fault = service.repairType.nameEn;
      const path = repairPath(brand.slug, model.name, fault, model.id, service.id);
      const modelPath = path.split("/").slice(0, -1).join("/");
      models.set(modelPath, { path: modelPath, label: model.name, updatedAt: model.updatedAt });
      return {
        path, label: `${model.name} ${fault}`,
        updatedAt: service.updatedAt,
        detail: service.merchantServices.map((offer) => `${offer.merchant.name}: €${Number(offer.price).toFixed(2)}`).join(" · "),
      };
    });
    return [...legacy, ...models.values(), ...detailPages];
  }

  if (section === "stores") {
    const stores = await prisma.merchant.findMany({
      where: { isActive: true },
      select: { id: true, name: true, address: true, phone: true, updatedAt: true, merchantHours: { select: { dayOfWeek: true } } },
      orderBy: { id: "asc" },
    });
    return stores.filter(isStoreListingReady).map((store) => ({
      path: "/stores/" + store.id,
      label: store.name,
      detail: [store.address, store.phone].filter(Boolean).join(" · "),
      updatedAt: store.updatedAt,
    }));
  }

  const items = (await shopItems()).filter((item) => item.offers.some((offer) => offer.available > 0));
  if (section === "products") {
    return items.map((item) => ({
      path: "/accessories/" + encodeURIComponent(item.sku),
      label: item.name,
      detail: item.offers.filter((offer) => offer.available > 0)
        .map((offer) => `${offer.shop}: €${(offer.cents / 100).toFixed(2)}`).join(" · "),
    }));
  }

  const paths = [
    "/", "/blog", "/accessories", "/deals", "/repair/booking", "/trade-in",
    "/contact", "/help/trade-in", "/info/delivery", "/info/returns", "/info/warranty", "/repairs", "/stores",
    ...(await settings()).posts.map((post) => "/blog/" + encodeURIComponent(post.slug)),
    ...guides.map((guide) => "/guides/" + encodeURIComponent(guide.slug)),
    ...items.map((item) => "/collections/" + encodeURIComponent(item.categorySlug)),
  ];
  if (items.some((item) => ["phones", "new-phones", "smartphones"].includes(item.categorySlug))) paths.push("/phones");
  return [...new Set(paths)].sort().map((path) => ({ path, label: path }));
}

export const escapeXml = (value: string) => value.replace(/[<>&"']/g, (char) => ({
  "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;",
}[char] ?? char));

export function xmlResponse(body: string) {
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n' + body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function llmsResponse(full: boolean) {
  const { indexableOrigin } = await import("./origin");
  const origin = indexableOrigin();
  if (!origin) return new Response(null, { status: 404 });
  const groups = await Promise.all(sections.map(async (section) => {
    const entries = (await discoveryEntries(section)).filter((entry) =>
      full || section === "stores" || ["/repairs", "/accessories", "/stores", "/info/warranty", "/info/returns", "/info/delivery"].includes(entry.path),
    );
    const inline = (value: string) => value.replace(/\s+/g, " ").replace(/[[\]<>\\]/g, "\\$&");
    return [`## ${section}`, "", ...entries.map((entry) =>
      `- [${inline(entry.label)}](${new URL(entry.path, origin).href}): ${entry.detail && full ? inline(entry.detail) : "Source page"}${entry.updatedAt && full ? " · " + entry.updatedAt.toISOString() : ""}`,
    )].join("\n");
  }));
  const api = [
    "## Read-only agent access",
    "- OpenAPI: " + new URL("/openapi.json", origin).href,
    "- API catalog: " + new URL("/.well-known/api-catalog", origin).href,
    "- MCP server card: " + new URL("/.well-known/mcp/server-card.json", origin).href,
    "- Agent skills index: " + new URL("/agent-skills/index.json", origin).href,
    "- Repair API: " + new URL("/api/public/repairs", origin).href,
    "- Product API: " + new URL("/api/public/products", origin).href,
    "- Store API: " + new URL("/api/public/stores", origin).href,
    "- MCP endpoint: " + new URL("/mcp", origin).href,
    "All catalog endpoints are read-only. Prices come from active listings. Unverified duration, warranty, compatibility, or stock facts are not asserted.",
  ].join("\n");
  return new Response(["# IERepair", "> Dublin shop locations, repair quotes and product listings.", ...groups, api].join("\n\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
