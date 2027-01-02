import Link from "next/link";
import { settings } from "@/lib/retail-settings";
import { prisma } from "@/lib/prisma";
import menuImageData from "@/lib/retail-menu-assets.json";
import { BasketDrawer } from "./shop-interactions";

type MenuImageAsset = {
  menu: string;
  submenu: string;
  name: string;
  href: string;
  imageUrl: string;
  imageFile: string;
  imageMethod: string;
};

const menuAssets = menuImageData as MenuImageAsset[];
const productFamilyMenus = [
  { label: "Phones", href: "/phones" },
  { label: "Tablets", href: "/collections/tablets" },
  { label: "Laptops", href: "/collections/laptops" },
];

type MenuSection = {
  title: string;
  links: MenuImageAsset[];
};

function assetsFor(menu: string) {
  return menuAssets.filter((asset) => asset.menu === menu);
}

function menuHref(asset: MenuImageAsset) {
  if (asset.menu === "Phones") {
    const brand = asset.submenu === "iPhone" || asset.name.toLowerCase().includes("iphone")
      ? "Apple"
      : asset.submenu === "Samsung" || asset.name.toLowerCase().includes("samsung")
        ? "Samsung"
        : asset.submenu === "More brands" && asset.name !== "More brands" && asset.name !== "Shop all ›"
          ? asset.name.replace(/ Series$/i, "")
          : "";
    return brand ? `/phones?brand=${encodeURIComponent(brand)}` : "/phones";
  }
  if (asset.menu === "Tablets") return "/collections/tablets";
  if (asset.menu === "Laptops") return "/collections/laptops";
  if (asset.menu === "Repair") return "/repairs";
  if (asset.name.toLowerCase() === "phone cases") return categoryHref("Phone Cases");
  if (asset.submenu && asset.name !== asset.submenu && !asset.name.startsWith("Shop all") && !asset.name.startsWith("View all")) {
    return categoryHref(asset.name);
  }
  return "/accessories";
}

function MenuImageLink({
  asset,
  className = "",
}: {
  asset: MenuImageAsset;
  className?: string;
}) {
  const captured = asset.imageMethod === "screenshot_crop";
  return (
    <Link className={`mega-menu-image-link${captured ? " mega-captured-link" : ""} ${className}`} href={menuHref(asset)} aria-label={asset.name}>
      <img src={asset.imageUrl} alt="" loading="eager" />
      {!captured && <span>{asset.name}</span>}
    </Link>
  );
}

function menuSections(rows: MenuImageAsset[]): MenuSection[] {
  const titles = [...new Set(rows.map((row) => row.submenu).filter(Boolean))];
  return titles.map((title) => ({ title, links: rows.filter((row) => row.submenu === title) }));
}

function MenuFooterLink({ asset }: { asset?: MenuImageAsset }) {
  if (!asset) return null;
  return <MenuImageLink asset={asset} className="mega-footer-image-link" />;
}

function categoryHref(category: string) {
  return `/accessories?category=${encodeURIComponent(category)}`;
}

function CategoryMenu({
  storeNames,
}: {
  storeNames: string[];
}) {
  const rows = assetsFor("Accessories");
  const featured = rows.filter((row) => row.submenu === "MOST WANTED");
  const promo = featured[0];
  const featuredTiles = featured.slice(1);
  const groups = menuSections(rows.filter((row) => row.submenu && row.submenu !== "MOST WANTED"));
  const footer = rows.find((row) => row.name.startsWith("View all"));
  const storeCopy = storeNames.length
    ? `Collect in ${storeNames.length > 1 ? `${storeNames.slice(0, -1).join(", ")} or ${storeNames.at(-1)}` : storeNames[0]}, or get it delivered.`
    : "Collect from a local shop, or get it delivered.";

  return (
    <div className="mega-panel accessories-mega" role="group" aria-label="Accessories menu">
      <div className="mega-featured">
        <p>Most wanted</p>
        {promo && (
          <Link className="mega-promo-card" href={menuHref(promo)}>
            <img src={promo.imageUrl} alt="" loading="eager" />
          </Link>
        )}
        <div className="mega-featured-grid">
          {featuredTiles.map((asset) => <MenuImageLink asset={asset} className="mega-feature-card" key={asset.imageFile} />)}
        </div>
      </div>
      <div className="mega-category-columns">
        {groups.map((group) => (
          <section className="mega-category-group" key={group.title}>
            {group.links.map((asset, index) => (
              <MenuImageLink asset={asset} className={index === 0 ? "mega-category-title" : asset.name.startsWith("Shop all") ? "mega-view-all" : ""} key={asset.imageFile} />
            ))}
          </section>
        ))}
      </div>
      <div className="mega-footer">
        <span>{storeCopy}</span>
        <MenuFooterLink asset={footer} />
      </div>
    </div>
  );
}

function ProductFamilyMenu({
  label,
  href,
}: {
  label: string;
  href: string;
}) {
  const rows = assetsFor(label);
  const featured = label === "Phones"
    ? rows.filter((row) => row.submenu === "MOST WANTED")
    : rows.filter((row) => !row.name.startsWith("View all"));
  const footer = rows.find((row) => row.name.startsWith("View all"));
  const groups = label === "Phones" ? menuSections(rows.filter((row) => row.submenu && row.submenu !== "MOST WANTED")) : [];

  return (
    <div className="retail-menu-entry has-mega">
      <Link className="retail-menu-link" href={href}>{label}</Link>
      <details className="retail-menu-disclosure">
        <summary aria-label={`Show ${label} links`}><span aria-hidden="true">⌄</span></summary>
      </details>
      <div className={`mega-panel family-mega${label === "Phones" ? " family-mega-phones" : " family-mega-simple"}`} role="group" aria-label={`${label} menu`}>
        {label === "Phones" ? (
          <>
            <aside className="mega-featured">
              <p>Most wanted</p>
              <div className="mega-featured-grid">{featured.map((asset) => <MenuImageLink asset={asset} className="mega-feature-card mega-family-feature-card" key={asset.imageFile} />)}</div>
            </aside>
            <div className="mega-category-columns">
              {groups.map((group) => (
                <section className="mega-category-group" key={group.title}>
                  {group.links.map((asset, index) => <MenuImageLink asset={asset} className={index === 0 ? "mega-category-title" : ""} key={asset.imageFile} />)}
                </section>
              ))}
            </div>
          </>
        ) : (
          <div className={`family-feature-grid family-feature-grid-${label.toLowerCase()}`}>
            {featured.map((asset) => <MenuImageLink asset={asset} className="mega-feature-card mega-family-feature-card" key={asset.imageFile} />)}
          </div>
        )}
        <div className="mega-footer">
          <span>Browse the current listings or visit a local shop.</span>
          <MenuFooterLink asset={footer} />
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

function MenuTrigger({ label, href, hasMenu = false, imageAsset }: { label: string; href: string; hasMenu?: boolean; imageAsset?: MenuImageAsset }) {
  return (
    <div className={`retail-menu-entry${hasMenu ? " has-mega" : ""}`}>
      <Link className="retail-menu-link" href={href}>{label}</Link>
      {hasMenu && (
        <details className="retail-menu-disclosure">
          <summary aria-label={`Show ${label} links`}><span aria-hidden="true">⌄</span></summary>
        </details>
      )}
      {hasMenu && imageAsset && (
        <div className="mega-panel repair-mega" role="group" aria-label="Repair menu">
          <MenuImageLink asset={imageAsset} className="repair-mega-image" />
        </div>
      )}
    </div>
  );
}

export default async function ShopNav() {
  const [siteSettings, shops] = await Promise.all([
    settings(),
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
              />
            ))}
            <div className="retail-menu-entry has-mega">
              <Link className="retail-menu-link" href="/accessories">Accessories</Link>
              <details className="retail-menu-disclosure">
                <summary aria-label="Show Accessories links"><span aria-hidden="true">⌄</span></summary>
              </details>
              <CategoryMenu storeNames={storeNames} />
            </div>
            <MenuTrigger label="Repair" href="/repairs" hasMenu imageAsset={assetsFor("Repair")[0]} />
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
                    {assetsFor(menu.label).map((asset) => <MenuImageLink asset={asset} key={asset.imageFile} />)}
                  </div>
                </details>
              ))}
              <details><summary>Accessories</summary><div>{assetsFor("Accessories").map((asset) => <MenuImageLink asset={asset} key={asset.imageFile} />)}</div></details>
              <MenuImageLink asset={assetsFor("Repair")[0]} />
              <Link href="/stores">Stores</Link>
              <Link href="/order?track=1">Track an order</Link>
            </div>
          </details>
        </div>
      </header>
    </>
  );
}
