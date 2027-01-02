import { settings } from "./retail-settings";
import { prisma } from "./prisma";
import { findProductBySku } from "./catalog/queries";

export async function shopItems() {
  const rows = await prisma.product.findMany({
    where: { isActive: true, status: "active", category: { visible: true } },
    include: {
      category: true,
      merchantProducts: {
        where: {
          isActive: true,
          price: { gt: 0 },
          merchant: { isActive: true },
        },
        select: {
          id: true,
          available: true,
          price: true,
          merchant: { select: { id: true, name: true, address: true, eircode: true } },
        },
      },
    },
    orderBy: { id: "asc" },
  });
  const { variants } = await settings();
  return rows.map((p) => ({
    variant: variants.find((v) => v.sku === (p.sku ?? "item-" + p.id)) || null,
    sku: p.sku ?? "item-" + p.id,
    name: p.nameEn || p.name,
    categorySlug: p.category.slug,
    category: p.category.nameEn,
    categoryImageUrl: p.category.imageUrl,
    images: p.images,
    brand: p.brand || (p.nameEn || p.name).split(" ")[0],
    image: p.images[0] || null,
    description: p.description,
    offers: p.merchantProducts.map((o) => ({
      id: o.id,
      shop: o.merchant.name,
      shopId: o.merchant.id,
      address: o.merchant.address,
      eircode: o.merchant.eircode,
      cents: Math.round(Number(o.price) * 100),
      available: o.available,
    })),
  }));
}
export type ShopItem = Awaited<ReturnType<typeof shopItems>>[number];
export { findProductBySku };
/** Repeat real catalogue entries for visual merchandising when the live feed is small. */
export function fillShopItems(items: ShopItem[], count: number): ShopItem[] {
  if (!items.length || count <= items.length) return items.slice(0, count);
  return Array.from({ length: count }, (_, index) => items[index % items.length]);
}
export const money = (cents: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
