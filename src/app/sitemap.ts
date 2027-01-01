import type { MetadataRoute } from "next";
import { discoveryPages } from "@/lib/discovery";
import { settings } from "@/lib/retail-settings";
import { prisma } from "@/lib/prisma";
import { shopItems } from "@/lib/shop";
import { guides } from "@/lib/buying-guides";
import { publishedRepairs } from "@/lib/published-repairs";
import { isStoreListingReady } from "@/lib/store-listing";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) return [];
  const items = (await shopItems()).filter((p) =>
    p.offers.some((o) => o.available > 0),
  );
  const stores = (await prisma.merchant.findMany({
    where: { isActive: true },
    select: { id: true, name: true, address: true, phone: true, merchantHours: { select: { dayOfWeek: true } } },
  })).filter(isStoreListingReady);
  const hasPhoneOffers = items.some((item) => ["phones", "new-phones", "smartphones"].includes(item.categorySlug));
  const routes = [
    "/",
    "/blog",
    ...(await settings()).posts.map((p) => "/blog/" + p.slug),
    ...[...discoveryPages(items).keys()].map((s) => "/local/" + s),
    ...stores.map((s) => "/stores/" + s.id),
    ...(hasPhoneOffers ? ["/phones"] : []),
    "/accessories",
    "/deals",
    "/search",
    "/repair/book",
    "/repair/booking",
    "/trade-in",
    "/contact",
    "/help/trade-in",
    "/info/delivery",
    "/info/returns",
    "/info/warranty",
    "/repairs",
    "/stores",
    ...items.map((p) => "/accessories/" + encodeURIComponent(p.sku)),
    ...new Set(
      items.map((p) => "/collections/" + encodeURIComponent(p.categorySlug)),
    ),
    ...(await publishedRepairs()).map((p) => "/repairs/" + p.slug),
    ...guides.map((g) => "/guides/" + g.slug),
  ];
  return [...new Set(routes)].map((path) => ({
    url: new URL(path, origin).href,
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority: path === "/" ? 1 : path.startsWith("/accessories/") || path === "/repair/book" || path === "/repair/booking" ? 0.8 : 0.6,
  }));
}
