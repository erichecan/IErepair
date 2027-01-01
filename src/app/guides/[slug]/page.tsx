import Link from "next/link";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import { notFound } from "next/navigation";
import { guides } from "@/lib/buying-guides";
import { shopItems, money } from "@/lib/shop";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
async function guide({ params }: Props) {
  const { slug } = await params;
  return guides.find((g) => g.slug === slug) ?? notFound();
}
export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}
export async function generateMetadata(props: Props) {
  const g = await guide(props);
  return {
    title: g.title + " | TICTECH",
    description: g.answer,
    alternates: (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL)
      ? { canonical: new URL("/guides/" + g.slug, process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL).href }
      : undefined,
  };
}
export default async function Guide(props: Props) {
  const g = await guide(props);
  const product = (await shopItems()).find((item) => item.sku === g.sku);
  const productOffers = product?.offers.filter((offer) => offer.available > 0) ?? [];
  return (
    <>
      <ShopNav />
      <main className="local-shop editorial-article-page">
      <div className="catalogue-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/blog">Guides</Link><span>/</span><span>{g.title}</span></div>
      <article className="editorial-article">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: g.title,
              articleBody: g.answer + " " + g.detail,
              inLanguage: "en-IE",
            }).replace(/</g, "\\u003c"),
          }}
        />
        <header><span className="repair-eyebrow">BUYING GUIDE</span><h1>{g.title}</h1><p className="editorial-article-lede">{g.answer}</p></header>
        <div className="editorial-article-body"><h2>What to check</h2><p>{g.detail}</p><h2>Before you order</h2><p>Compare the exact item details with your device. If compatibility or stock is unclear, contact the selected shop for confirmation before travelling.</p></div>
        {product && <aside className="editorial-product-card">{product.image && <img src={product.image} alt={product.name} />}<div><span>RELATED PRODUCT</span><h2>{product.name}</h2><p>{productOffers.length ? `From ${money(Math.min(...productOffers.map((offer) => offer.cents)))}` : "Check local availability"}</p><Link href={`/accessories/${encodeURIComponent(product.sku)}`}>View product details →</Link></div></aside>}
        <aside className="editorial-help"><div><h2>Need a second opinion?</h2><p>Ask a local TICTECH shop to check fit and availability.</p></div><Link href="/stores">Find a shop →</Link></aside>
        <nav className="editorial-related"><h2>More buying guides</h2>{guides.filter((item) => item.slug !== g.slug).map((item) => <Link key={item.slug} href={`/guides/${item.slug}`}>{item.title} →</Link>)}</nav>
      </article>
      </main>
      <ShopFooter />
    </>
  );
}
