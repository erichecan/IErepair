import { Sort } from "@/components/shop-interactions";
import Link from "next/link";
import ShopFAQ from "@/components/shop-faq";
import Locations from "@/components/shop-locations";
import Cards from "@/components/shop-cards";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import { shopItems } from "@/lib/shop";
import { getSiteContentMap } from "@/lib/site-content";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const content = await getSiteContentMap(["seo.accessories.title", "seo.accessories.description"]);
  const title = content.get("seo.accessories.title")?.value;
  const description = content.get("seo.accessories.description")?.value;
  return { title: typeof title === "string" && title ? title : "Accessories | TICTECH", description: typeof description === "string" && description ? description : "Shop phone cases, chargers, audio and useful tech from local Irish shops." };
}
export default async function Catalogue({
  searchParams,
}: {
  searchParams: Promise<{
    cond?: string;
    page?: string;
    q?: string;
    category?: string;
    sort?: string;
    brand?: string;
    store?: string;
    max?: string;
    stock?: string;
    variant?: string;
  }>;
}) {
  const {
      cond = "",
      page = "1",
      q = "",
      category = "",
      sort = "",
      brand = "",
      store = "",
      max = "",
      stock = "",
      variant = "",
    } = await searchParams,
    items = await shopItems();
  const matches = items.filter(
    (p) =>
      (!cond ||
        (cond === "used"
          ? !!p.variant?.condition &&
            p.variant.condition.toLowerCase() !== "new"
          : p.variant?.condition?.toLowerCase() === "new")) &&
      (!category || p.category === category) &&
      (!brand || p.brand === brand) &&
      (!variant ||
        [p.variant?.storage, p.variant?.condition, p.variant?.family].includes(
          variant,
        )) &&
      (!(stock || store || max) ||
        p.offers.some(
          (o) =>
            o.available > 0 &&
            (!store || String(o.shopId) === store) &&
            (!max || o.cents <= Number(max) * 100),
        )) &&
      p.name.toLowerCase().includes(q.toLowerCase()),
  );
  const lowest = (p: (typeof items)[number]) =>
    Math.min(...p.offers.filter((o) => o.available > 0).map((o) => o.cents));
  if (sort === "price-desc") matches.sort((a, b) => lowest(b) - lowest(a));
  if (sort === "price" || sort === "price-asc")
    matches.sort((a, b) => lowest(a) - lowest(b));
  const pages = Math.ceil(matches.length / 36),
    current = Math.min(pages || 1, Math.max(1, parseInt(page) || 1));
  const filters = await searchParams;
  return (
    <>
      <ShopNav />
      <main className="local-shop catalogue">
        <Link href="/">Home</Link> / Shop
        <h1>{category || "Shop all tech"}</h1>
        <div className="filter-row">
          <div>
            {[
              ["", "All"],
              ["new", "Brand new"],
              ["used", "Used"],
            ].map(([value, text]) => (
              <Link
                key={value}
                aria-current={cond === value ? "page" : undefined}
                href={{ query: { ...filters, cond: value, page: 1 } }}
              >
                {text}
              </Link>
            ))}
          </div>
          <span>{matches.length} products</span>
          <Sort value={sort === "price" ? "price-asc" : sort} />
        </div>
        <details className="more-filters">
          <summary>More filters</summary>
          <form>
            <input type="hidden" name="cond" value={cond} />
            <input type="hidden" name="sort" value={sort} />
            <input name="q" aria-label="Keywords" defaultValue={q} />
            <select
              aria-label="Category"
              name="category"
              defaultValue={category}
            >
              <option value="">All categories</option>
              {Array.from(new Set(items.map((p) => p.category))).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select aria-label="Brand" name="brand" defaultValue={brand}>
              <option value="">All brands</option>
              {[...new Set(items.map((p) => p.brand))].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
            <select aria-label="Shop" name="store" defaultValue={store}>
              <option value="">All shops</option>
              {[
                ...new Map(
                  items.flatMap((p) =>
                    p.offers.map((o) => [o.shopId, o.shop] as const),
                  ),
                ),
              ].map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              name="max"
              aria-label="Maximum price"
              placeholder="Maximum €"
              defaultValue={max}
            />
            <select
              name="variant"
              aria-label="Series, storage or condition"
              defaultValue={variant}
            >
              <option value="">All specifications</option>
              {[
                ...new Set(
                  items
                    .flatMap((p) => [
                      p.variant?.family,
                      p.variant?.storage,
                      p.variant?.condition,
                    ])
                    .filter(Boolean),
                ),
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                name="stock"
                value="1"
                defaultChecked={!!stock}
              />{" "}
              In stock only
            </label>
            <button>Apply</button>
          </form>
        </details>
        <Cards items={matches.slice((current - 1) * 36, current * 36)} />
        {!matches.length && (
          <Link href="/accessories">No matching products. Clear filters →</Link>
        )}
        {pages > 1 && (
          <nav>
            {Array.from({ length: pages }, (_, i) => (
              <Link key={i} href={{ query: { ...filters, page: i + 1 } }}>
                {i + 1}
              </Link>
            ))}
          </nav>
        )}
        <ShopFAQ category={category || "products"} />
        <Locations />
      </main>
      <ShopFooter />
    </>
  );
}
