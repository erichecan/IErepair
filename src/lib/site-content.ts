import { prisma } from "@/lib/prisma";

export type ContentType = "text" | "imageUrl" | "json";
export async function getSiteContent<T = unknown>(key: string, fallback?: T): Promise<T | undefined> {
  const row = await prisma.siteContent.findUnique({ where: { key }, select: { value: true } });
  return row ? row.value as T : fallback;
}

export async function getSiteContentMap(keys: string[]) {
  const rows = await prisma.siteContent.findMany({ where: { key: { in: keys } } });
  return new Map(rows.map((row) => [row.key, { value: row.value, type: row.type }]));
}

export function contentPaths(key: string) {
  if (key.startsWith("home.")) return ["/"];
  if (key.startsWith("footer.")) return ["/", "/stores", "/contact"];
  if (key.startsWith("seo.home.")) return ["/"];
  if (key.startsWith("seo.accessories.")) return ["/accessories"];
  if (key.startsWith("seo.phones.")) return ["/phones"];
  if (key.startsWith("seo.repairs.") || key.startsWith("repair.")) return ["/repairs", "/repair/booking", "/repair/request"];
  if (key.startsWith("site.")) return ["/"];
  return ["/"];
}

export function validateSiteContent(key: string, value: unknown, type: unknown) {
  if (!/^[a-zA-Z0-9._-]{1,120}$/.test(key)) return "key must contain only letters, numbers, dot, underscore or dash";
  if (!["text", "imageUrl", "json"].includes(String(type))) return "type must be text, imageUrl or json";
  if (type === "text" && typeof value !== "string") return "text content must be a string";
  if (type === "imageUrl" && (typeof value !== "string" || (value !== "" && !/^https:\/\//i.test(value)))) return "imageUrl must be an https URL or an empty string";
  if (type === "json" && (value === null || typeof value !== "object")) return "json content must be an object or array";
  if (["home.hero.ctaUrl", "home.promo.bannerUrl"].includes(key) && typeof value === "string" && value !== "" && !value.startsWith("/") && !/^https:\/\//i.test(value)) return `${key} must be a site path or https URL`;
  if (key === "repair.services") {
    if (!Array.isArray(value) || value.length > 200) return "repair.services must be an array with up to 200 entries";
    for (const [index, item] of value.entries()) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return `repair.services[${index}] must be an object`;
      const service = item as Record<string, unknown>;
      if (Object.keys(service).some((field) => !["name", "priceFrom", "description"].includes(field))) return `repair.services[${index}] has unknown fields`;
      if (typeof service.name !== "string" || !service.name.trim() || typeof service.description !== "string" || typeof service.priceFrom !== "number" || !Number.isFinite(service.priceFrom) || service.priceFrom < 0) return `repair.services[${index}] requires name, non-negative priceFrom and description`;
    }
  }
  return null;
}
