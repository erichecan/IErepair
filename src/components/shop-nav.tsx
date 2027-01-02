import Link from "next/link";
import { settings } from "@/lib/retail-settings";
import { shopItems } from "@/lib/shop";
import { prisma } from "@/lib/prisma";
import { BasketDrawer } from "./shop-interactions";

const accessoryGroups = [
  { title: "Audio", categories: ["Earbuds", "Earbuds & Headphones", "Headphones", "Microphones", "Speakers"] },
  { title: "Wearables", categories: ["Smart Watches"] },
  { title: "Charging & Connectivity", categories: ["Adapters", "Cables", "Chargers", "Networking"] },
  { title: "Phone Accessories", categories: ["Screen Protectors", "Holders & Stands", "Selfie Sticks"] },
  { title: "Others", categories: ["Massage", "New Arrivals", "Personal Care", "Stylus Pens", "Walkie Talkies"] },
  { title: "Car Accessories", categories: ["Car Accessories", "Dash Cams"] },
  { title: "Gaming Accessories", categories: ["Gaming", "Keyboards", "Mice", "Mouse Pads"] },
  { title: "Computer Accessories", categories: ["Bags", "Camera Accessories"] },
];

type FamilyMenuGroup = { title: string; links: ReadonlyArray<readonly [string, string]> };
type ProductFamilyMenuConfig = {
  label: string;
  href: string;
  symbol: string;
  categorySlugs: string[];
  groups: FamilyMenuGroup[];
};

const productFamilyMenus: ProductFamilyMenuConfig[] = [
  {
    label: "Phones",
    href: "/phones",
    symbol: "▯",
    categorySlugs: ["phones", "new-phones", "smartphones"],
    groups: [
      { title: "Browse phones", links: [["All phones", "/phones"], ["New phones", "/phones?condition=new"], ["Refurbished phones", "/phones?condition=refurbished"]] },
      { title: "Repair", links: [["Phone repairs", "/repairs"], ["Book a repair", "/repair/book"]] },
      { title: "Support", links: [["Warranty support", "/info/warranty"]] },
      { title: "Visit us", links: [["Find a local shop", "/stores"]] },
    ],
  },
  {
    label: "Tablets",
    href: "/collections/tablets",
    symbol: "▱",
    categorySlugs: ["tablets", "ipad", "android-tablets"],
    groups: [
      { title: "Browse tablets", links: [["All tablets", "/collections/tablets"]] },
      { title: "Repair", links: [["Tablet repairs", "/repairs"], ["Book a repair", "/repair/book"]] },
      { title: "Visit us", links: [["Find a local shop", "/stores"]] },
    ],
  },
  {
    label: "Laptops",
    href: "/collections/laptops",
    symbol: "▱",
    categorySlugs: ["laptops", "macbooks", "computers"],
    groups: [
      { title: "Browse laptops", links: [["All laptops", "/collections/laptops"]] },
      { title: "Repair", links: [["Laptop repairs", "/repairs"], ["Book a repair", "/repair/book"]] },
      { title: "Visit us", links: [["Find a local shop", "/stores"]] },
    ],
  },
];

function categoryHref(category: string) {
  return `/accessories?category=${encodeURIComponent(category)}`;
}

function CategoryMenu({
  products,
  storeNames,
}: {
  products: Awaited<ReturnType<typeof shopItems>>;
  storeNames: string[];
}) {
  const counts = new Map<string, number>();
  for (const product of products) counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  const categories = new Map<string, (typeof products)[number]>();
  for (const product of products) if (!categories.has(product.category)) categories.set(product.category, product);
  const featured = [...categories.entries()]
    .sort(([a, productA], [b, productB]) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b))
    .slice(0, 4);
  const storeCopy = storeNames.length
    ? `Collect in ${storeNames.length > 1 ? `${storeNames.slice(0, -1).join(", ")} or ${storeNames.at(-1)}` : storeNames[0]}, or get it delivered.`
    : "Collect from a local shop, or get it delivered.";

  return (
    <div className="mega-panel accessories-mega" role="group" aria-label="Accessories menu">
      <div className="mega-featured">
        <p>Most wanted</p>
        <div className="mega-featured-grid">
          {featured.map(([name, product]) => (
            <Link className="mega-feature-card" href={categoryHref(name)} key={name}>
              {product.categoryImageUrl || product.image ? <img src={product.categoryImageUrl || product.image || ""} alt="" /> : <span className="mega-category-placeholder">{name.slice(0, 1)}</span>}
              <b>{name}</b>
              <small>{counts.get(name)} products</small>
            </Link>
          ))}
        </div>
      </div>
      <div className="mega-category-columns">
        {accessoryGroups.map((group) => {
          const names = group.categories.filter((name) => counts.has(name));
          return (
            <section className="mega-category-group" key={group.title}>
              <Link className="mega-category-title" href="/accessories">{group.title}</Link>
              {names.map((name) => <Link href={categoryHref(name)} key={name}>{name}</Link>)}
              <Link className="mega-view-all" href="/accessories">Shop all ›</Link>
            </section>
          );
        })}
      </div>
      <div className="mega-footer">
        <span>{storeCopy}</span>
        <Link href="/accessories">View all {products.length} products →</Link>
      </div>
    </div>
  );
}

function ProductFamilyMenu({
  label,
  href,
  symbol,
  count,
  groups,
}: {
  label: string;
  href: string;
  symbol: string;
  count: number;
  groups: ReadonlyArray<FamilyMenuGroup>;
}) {
  return (
    <div className="retail-menu-entry has-mega">
      <Link className="retail-menu-link" href={href}>{label}</Link>
      <details className="retail-menu-disclosure">
        <summary aria-label={`Show ${label} links`}><span aria-hidden="true">⌄</span></summary>
      </details>
      <div className="mega-panel family-mega" role="group" aria-label={`${label} menu`}>
        <aside className="mega-featured">
          <p>Most wanted</p>
          <div className="mega-family-card">
            <span className="mega-family-symbol" aria-hidden="true">{symbol}</span>
            <b>{label}</b>
            <small>{count} products currently listed</small>
            <Link href={href}>Browse {label.toLowerCase()} ›</Link>
          </div>
        </aside>
        <div className="mega-category-columns">
          {groups.map((group) => (
            <section className="mega-category-group" key={group.title}>
              <b className="mega-category-title">{group.title}</b>
              {group.links.map(([text, target]) => <Link href={target} key={text}>{text}</Link>)}
            </section>
          ))}
        </div>
        <div className="mega-footer">
          <span>Browse the current listings or visit a local shop.</span>
          <Link href={href}>View all {label.toLowerCase()} →</Link>
        </div>
      </div>
    </div>
  );
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 5 5" /></svg>;
}

function AccountIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.4" /><path d="M5.5 20c.5-3.5 2.7-5.4 6.5-5.4s6 1.9 6.5 5.4" /></svg>;
}

function MenuTrigger({ label, href, hasMenu = false }: { label: string; href: string; hasMenu?: boolean }) {
  return (
    <div className={`retail-menu-entry${hasMenu ? " has-mega" : ""}`}>
      <Link className="retail-menu-link" href={href}>{label}</Link>
      {hasMenu && (
        <details className="retail-menu-disclosure">
          <summary aria-label={`Show ${label} links`}><span aria-hidden="true">⌄</span></summary>
        </details>
      )}
    </div>
  );
}

export default async function ShopNav() {
  const [siteSettings, products, shops] = await Promise.all([
    settings(),
    shopItems(),
    prisma.merchant.findMany({ where: { isActive: true }, select: { name: true } }),
  ]);
  const storeNames = shops.map((shop) => shop.name.replace(/^tictech\s*/i, "").trim()).filter(Boolean);

  return (
    <>
      {siteSettings.banner && <div className="notice">{siteSettings.banner}</div>}
      <header className="retail-header">
        <div className="retail-row">
          <Link href="/" className="wordmark" aria-label="TICTECH home">
            <img src="/tictech-logo.png" alt="TICTECH — Your local tech & vapes specialist" />
          </Link>

          <nav className="retail-main-nav" aria-label="Main navigation">
            {productFamilyMenus.map((menu) => (
              <ProductFamilyMenu
                key={menu.label}
                label={menu.label}
                href={menu.href}
                symbol={menu.symbol}
                count={products.filter((product) => menu.categorySlugs.some((slug) => slug === product.categorySlug)).length}
                groups={menu.groups}
              />
            ))}
            <div className="retail-menu-entry has-mega">
              <Link className="retail-menu-link" href="/accessories">Accessories</Link>
              <details className="retail-menu-disclosure">
                <summary aria-label="Show Accessories links"><span aria-hidden="true">⌄</span></summary>
              </details>
              <CategoryMenu products={products} storeNames={storeNames} />
            </div>
            <MenuTrigger label="Repair" href="/repairs" />
            <MenuTrigger label="Stores" href="/stores" />
          </nav>

          <form className="retail-search" action="/search" role="search">
            <input name="q" aria-label="Search products" placeholder="Search tech" />
            <button aria-label="Search"><SearchIcon /></button>
          </form>
          <Link className="retail-account" href="/account/bookings" aria-label="My account"><AccountIcon /></Link>
          <BasketDrawer />

          <details className="mobile-menu">
            <summary aria-label="Open or close menu"><span aria-hidden="true" /></summary>
            <div className="mobile-menu-panel">
              <b>Menu</b>
              {productFamilyMenus.map((menu) => (
                <details key={menu.label}>
                  <summary>{menu.label}</summary>
                  <div>
                    {menu.groups.flatMap((group) => group.links).map(([text, target]) => <Link key={`${menu.label}-${text}`} href={target}>{text}</Link>)}
                  </div>
                </details>
              ))}
              <details><summary>Accessories</summary><div>{products.map((product) => product.category).filter((name, index, names) => names.indexOf(name) === index).map((name) => <Link key={name} href={categoryHref(name)}>{name}</Link>)}</div></details>
              <Link href="/repairs">Repair</Link>
              <Link href="/stores">Stores</Link>
              <Link href="/order?track=1">Track an order</Link>
            </div>
          </details>
        </div>
      </header>
    </>
  );
}
