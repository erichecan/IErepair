import type { Metadata } from "next";
import Link from "next/link";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Locations from "@/components/shop-locations";
import Promises from "@/components/shop-promises";
import Cards from "@/components/shop-cards";
import { Showcase } from "@/components/shop-interactions";
import { shopItems } from "@/lib/shop";
import { getSiteContentMap } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "TICTECH — Your local tech & vapes specialist",
  description:
    "Shop phones, accessories and local services from TICTECH shops across Ireland.",
  icons: { icon: "/tictech-logo.png" },
};

const categoryOrder = [
  "Car accessories",
  "Laptop accessories",
  "Charging",
  "Gaming",
  "Electronic gifts",
  "Audio",
  "Connectivity",
];

export default async function HomePage() {
  const [items, homeContent] = await Promise.all([
    shopItems(),
    getSiteContentMap([
      "home.promo.bannerText",
      "home.promo.bannerUrl",
      "home.hero.title",
      "home.hero.subtitle",
      "home.hero.imageUrl",
      "home.hero.ctaText",
      "home.hero.ctaUrl",
    ]),
  ]);
  const content = (key: string) => {
    const value = homeContent.get(key)?.value;
    return typeof value === "string" ? value : undefined;
  };
  const categories = Array.from(
    new Map(
      items.map((item) => [
        item.category,
        {
          name: item.category,
          slug: item.categorySlug,
          image: item.categoryImageUrl || item.image,
        },
      ]),
    ).values(),
  ).sort((a, b) => {
    const ai = categoryOrder.indexOf(a.name);
    const bi = categoryOrder.indexOf(b.name);
    return (ai < 0 ? categoryOrder.length : ai) - (bi < 0 ? categoryOrder.length : bi) || a.name.localeCompare(b.name);
  });

  return (
    <>
      <ShopNav />
      <main className="local-shop home-storefront">
        <Link
          className="campaign home-campaign"
          href={content("home.promo.bannerUrl") || "/accessories"}
        >
          {content("home.promo.bannerText") || "Shop the collection →"}
        </Link>

        <Showcase
          images={[
            "/images/home-hero/trade-in.png",
            "/images/home-hero/new-year-sale.png",
            "/images/home-hero/checked-tested.png",
          ]}
          photos={[
            "/shops/tictech-storefront.jpg",
            "/shops/tictech-storefront-2.jpg",
            "/shops/tictech-storefront-3.png",
          ]}
        />

        <Promises />

        <section className="home-store-band">
          <div className="home-store-intro">
            <span>LOCAL IRISH SHOPS</span>
            <h2>Your local Irish shop, just down the road.</h2>
            <Link href="/stores">All shops and hours →</Link>
          </div>
          <Locations
            variant="home"
            photos={[
              "/shops/tictech-storefront.jpg",
              "/shops/tictech-storefront-2.jpg",
              "/shops/tictech-storefront-3.png",
            ]}
          />
        </section>

        <section className="home-categories" aria-labelledby="home-categories-title">
          <h2 id="home-categories-title">Shop by category</h2>
          {categories.length ? (
            <nav className="tiles" aria-label="Shop by category">
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/accessories?category=${encodeURIComponent(category.name)}`}
                >
                  {category.image ? (
                    <img src={category.image} alt="" />
                  ) : (
                    <span className="home-category-placeholder">Tech</span>
                  )}
                  <span>{category.name}</span>
                </Link>
              ))}
            </nav>
          ) : (
            <p>Our product categories are being updated. Browse the full collection.</p>
          )}
        </section>

        <section className="home-collection" aria-labelledby="home-collection-title">
          <div className="home-section-heading">
            <h2 id="home-collection-title">In the collection</h2>
            <Link href="/accessories">Shop all tech →</Link>
          </div>
          {items.length ? (
            <Cards items={items.slice(0, 4)} />
          ) : (
            <p>New products are being added. Visit a local shop to see what is available.</p>
          )}
        </section>

        <section className="home-service-links" aria-label="Shop services">
          <Link href="/trade-in">
            <span>TRADE IN</span>
            <b>Give your old phone a new purpose.</b>
            <i>Get an estimate →</i>
          </Link>
          <Link href="/repair/booking">
            <span>REPAIRS</span>
            <b>Cracked screen? Let’s fix it.</b>
            <i>Book a repair →</i>
          </Link>
        </section>
      </main>
      <ShopFooter />
    </>
  );
}
