import { notFound } from "next/navigation";
import { cache } from "react";
import Link from "next/link";
import { shopItems } from "@/lib/shop";
import { discoveryPages } from "@/lib/discovery";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Cards from "@/components/shop-cards";
import ShopFAQ from "@/components/shop-faq";
import { money } from "@/lib/shop";
export const dynamic = "force-dynamic";
const load = cache(
  async (slug: string) =>
    discoveryPages(await shopItems()).get(slug) ?? notFound(),
);
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await load(slug);
  return {
    title: p.title + " | TICTECH",
    description: `${p.products.length} in-stock products at ${p.shop}, ${p.address}. Check local prices and collection availability.`,
    alternates: (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL)
      ? { canonical: new URL("/local/" + slug, process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL).href }
      : undefined,
  };
}
export default async function Local({ params }: Props) {
  const p = await load((await params).slug);
  const lowest = Math.min(...p.products.flatMap((product) => product.offers.filter((offer) => offer.shopId === p.shopId && offer.available > 0).map((offer) => offer.cents)));
  return (
    <>
      <ShopNav />
      <main className="local-shop catalogue local-discovery-page">
        <div className="catalogue-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/accessories">Shop</Link><span>/</span><span>{p.shop}</span></div>
        <header className="local-discovery-heading"><div><span className="repair-eyebrow">LOCAL STOCK &amp; COLLECTION</span><h1>{p.title}</h1><p>{p.address}{p.eircode ? ` · ${p.eircode}` : ""}</p></div><Link href={`/stores/${p.shopId}`}>Store details →</Link></header>
        <div className="local-discovery-summary"><b>{p.products.length} in-stock products</b><span>Prices from {money(lowest)}</span><span>Collection availability is confirmed by the shop after you place a request.</span></div>
        <Cards
          items={p.products.map((i) => ({
            ...i,
            offers: i.offers.filter((o) => o.shopId === p.shopId),
          }))}
        />
        <ShopFAQ category={p.products[0]?.category ?? "products"} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Store", name: p.shop, address: p.address, postalCode: p.eircode, url: (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL) ? new URL(`/stores/${p.shopId}`, process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL).href : undefined }).replace(/</g, "\\u003c") }} />
      </main>
      <ShopFooter />
    </>
  );
}
