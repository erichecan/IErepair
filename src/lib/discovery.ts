import type { ShopItem } from "./shop";
export function discoveryPages(items: ShopItem[]) {
  const pages = new Map<
    string,
    { title: string; shopId: number; shop: string; address: string; eircode: string | null; products: ShopItem[] }
  >();
  for (const product of items) {
    for (const offer of product.offers.filter((o) =>
      o.available > 0 && Boolean(o.address?.trim()) && !/preview|to be confirmed|tbc/i.test(o.address ?? ""),
    )) {
      const intents = [{ slug: product.categorySlug, label: product.category }];
      const family = product.variant?.family;
      if (family)
        intents.push({
          slug:
            product.categorySlug +
            "-" +
            family.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          label: family + " " + product.category,
        });
      for (const intent of intents) {
        const slug = intent.slug + "-shop-" + offer.shopId;
        const page = pages.get(slug) || {
          title: intent.label + " at " + offer.shop,
          shopId: offer.shopId,
          shop: offer.shop,
          address: offer.address ?? "",
          eircode: offer.eircode,
          products: [],
        };
        page.products.push(product);
        pages.set(slug, page);
      }
    }
  }
  // Only expose a landing page when it can help a shopper compare more than
  // one real item. This keeps supplier feed changes from creating thin URLs.
  for (const [slug, page] of pages) {
    const uniqueProducts = new Map(page.products.map((product) => [product.sku, product]));
    page.products = [...uniqueProducts.values()];
    if (page.products.length < 2) pages.delete(slug);
  }
  return pages;
}
