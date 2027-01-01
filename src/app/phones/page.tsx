import Link from "next/link";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Cards from "@/components/shop-cards";
import { Sort } from "@/components/shop-interactions";
import { shopItems } from "@/lib/shop";
import { getSiteContentMap } from "@/lib/site-content";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 12;
const PHONE_CATEGORIES = ["phones", "new-phones", "smartphones"];
type Params = {
  condition?: string;
  brand?: string;
  store?: string;
  stock?: string;
  max?: string;
  sort?: string;
  page?: string;
};

function href(params: Params, patch: Partial<Params> = {}) {
  const next = { ...params, ...patch };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(next)) {
    if (value && !(key === "page" && value === "1")) query.set(key, value);
  }
  const search = query.toString();
  return `/phones${search ? `?${search}` : ""}`;
}

export default async function Phones({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const condition = params.condition ?? "";
  const products = (await shopItems()).filter((item) => PHONE_CATEGORIES.includes(item.categorySlug));
  const conditionMatches = products.filter((item) => {
    const value = item.variant?.condition?.toLowerCase();
    if (condition === "new") return value === "new";
    if (condition === "refurbished")
      return ["used", "refurbished", "pre-owned", "renewed"].includes(value ?? "");
    return true;
  });
  const matches = conditionMatches.filter(
    (item) =>
      (!params.brand || item.brand === params.brand) &&
      (!params.store || item.offers.some((offer) => String(offer.shopId) === params.store && offer.available > 0)) &&
      (!params.stock || item.offers.some((offer) => offer.available > 0)) &&
      (!params.max || item.offers.some((offer) => offer.available > 0 && offer.cents <= Number(params.max) * 100)),
  );
  const minPrice = (item: (typeof products)[number]) =>
    item.offers.filter((offer) => offer.available > 0).reduce((price, offer) => Math.min(price, offer.cents), Infinity);
  if (params.sort === "price-asc" || params.sort === "price") matches.sort((a, b) => minPrice(a) - minPrice(b));
  if (params.sort === "price-desc") matches.sort((a, b) => minPrice(b) - minPrice(a));

  const pages = Math.ceil(matches.length / PAGE_SIZE);
  const current = Math.min(pages || 1, Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1));
  const pageItems = matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const brands = [...new Set(products.map((item) => item.brand))].sort();
  const shops = [...new Map(products.flatMap((item) => item.offers.map((offer) => [String(offer.shopId), offer.shop] as const)))];

  return (
    <>
      <ShopNav />
      <main className="local-shop catalogue phones-catalogue">
        <div className="catalogue-breadcrumb"><Link href="/">Home</Link><span>/</span><span>Phones</span></div>
        <header className="catalogue-heading">
          <div><h1>Phones</h1><p>Compare available new and refurbished phones from local shops.</p></div>
          <Link className="catalogue-secondary-link" href="/trade-in">Trade in your phone →</Link>
        </header>
        <nav className="filter-row phone-condition-tabs" aria-label="Phone condition">
          <Link aria-current={!condition ? "page" : undefined} href={href(params, { condition: "", page: "1" })}>All phones</Link>
          <Link aria-current={condition === "new" ? "page" : undefined} href={href(params, { condition: "new", page: "1" })}>Brand new</Link>
          <Link aria-current={condition === "refurbished" ? "page" : undefined} href={href(params, { condition: "refurbished", page: "1" })}>Refurbished</Link>
        </nav>
        <form className="catalogue-filter-panel phone-filter-panel" action="/phones" method="get">
          {condition && <input type="hidden" name="condition" value={condition} />}
          <label>Brand<select name="brand" defaultValue={params.brand ?? ""}><option value="">All brands</option>{brands.map((brand) => <option key={brand}>{brand}</option>)}</select></label>
          <label>Collect from<select name="store" defaultValue={params.store ?? ""}><option value="">Any local shop</option>{shops.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label>Maximum price<input name="max" type="number" min="0" step="1" placeholder="Any price" defaultValue={params.max ?? ""} /></label>
          <label className="phone-stock-filter"><input type="checkbox" name="stock" value="1" defaultChecked={Boolean(params.stock)} /> In stock</label>
          <button type="submit">Apply filters</button>
        </form>
        <div className="catalogue-toolbar">
          <span>{matches.length} {matches.length === 1 ? "phone" : "phones"}</span>
          <Sort value={params.sort === "price" ? "price-asc" : params.sort ?? ""} />
        </div>
        {pageItems.length ? <Cards items={pageItems} /> : (
          <section className="catalogue-empty-state">
            <h2>{products.length ? "No phones match these filters" : "Phone listings are being added"}</h2>
            <p>{products.length ? "Try a different condition, shop or price range." : "The current connected catalogue does not yet contain phone listings. We will show a phone here only when a real product and shop offer are available."}</p>
            <div><Link href="/phones">Clear filters</Link><Link href="/contact">Ask a local shop about a phone</Link></div>
          </section>
        )}
        {pages > 1 && <nav className="catalogue-pagination" aria-label="Phone pages">
          {current > 1 && <Link href={href(params, { page: String(current - 1) })}>← Previous</Link>}
          {Array.from({ length: pages }, (_, index) => index + 1).map((page) => <Link key={page} aria-current={page === current ? "page" : undefined} href={href(params, { page: String(page) })}>{page}</Link>)}
          {current < pages && <Link href={href(params, { page: String(current + 1) })}>Next →</Link>}
        </nav>}
        <section className="phone-catalogue-help"><h2>Need help choosing?</h2><p>Check stock and collection options on each product, or speak to a local shop before ordering.</p><Link href="/stores">View local shops →</Link></section>
      </main>
      <ShopFooter />
    </>
  );
}

export async function generateMetadata() {
  const [items, content] = await Promise.all([shopItems(), getSiteContentMap(["seo.phones.title", "seo.phones.description"])]);
  const hasPhoneOffers = items.some((item) => PHONE_CATEGORIES.includes(item.categorySlug) && item.offers.some((offer) => offer.available > 0));
  const title = content.get("seo.phones.title")?.value;
  const description = content.get("seo.phones.description")?.value;
  return {
    title: typeof title === "string" && title ? title : "Phones | TICTECH local shops",
    description: typeof description === "string" && description ? description : "Compare new and refurbished phones available from TICTECH local shops.",
    alternates: process.env.SITE_URL ? { canonical: new URL("/phones", process.env.SITE_URL).href } : undefined,
    robots: hasPhoneOffers ? undefined : { index: false, follow: true },
  };
}
