import Link from "next/link";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import { guides } from "@/lib/buying-guides";
import { settings } from "@/lib/retail-settings";
import { shopItems } from "@/lib/shop";

export const dynamic = "force-dynamic";
export default async function Blog() {
  const [storefront, products] = await Promise.all([settings(), shopItems()]);
  const posts = storefront.posts;
  const leadGuide = guides[0];
  const leadProduct = products.find((product) => product.sku === leadGuide?.sku);
  return (
    <>
      <ShopNav />
      <main className="local-shop editorial-page">
        <div className="catalogue-breadcrumb"><Link href="/">Home</Link><span>/</span><span>Guides &amp; news</span></div>
        <header className="editorial-heading"><span className="repair-eyebrow">TICTECH JOURNAL</span><h1>Guides, product advice &amp; local shop news</h1><p>Practical help for choosing tech, checking compatibility and getting support from a local shop.</p></header>
        {leadGuide && <article className="editorial-feature">
          <div className="editorial-feature-copy"><span>FEATURED GUIDE</span><h2>{leadGuide.title}</h2><p>{leadGuide.answer}</p><Link href={`/guides/${leadGuide.slug}`}>Read the guide →</Link></div>
          {leadProduct?.image ? <Link className="editorial-feature-image" href={`/accessories/${leadProduct.sku}`}><img src={leadProduct.image} alt={leadProduct.name} /></Link> : <div className="editorial-feature-image editorial-feature-placeholder" aria-hidden="true">TICTECH</div>}
        </article>}
        <section className="editorial-section"><div className="editorial-section-title"><h2>Buying guides</h2><p>Short answers to common compatibility and product questions.</p></div><div className="editorial-card-grid">
          {guides.map((guide) => {
            const product = products.find((item) => item.sku === guide.sku);
            return <article className="editorial-card" key={guide.slug}><Link href={`/guides/${guide.slug}`} className="editorial-card-image">{product?.image ? <img src={product.image} alt={product.name} /> : <span>Buying guide</span>}</Link><div><span>BUYING GUIDE</span><h3><Link href={`/guides/${guide.slug}`}>{guide.title}</Link></h3><p>{guide.answer}</p><Link className="editorial-read-link" href={`/guides/${guide.slug}`}>Read more →</Link></div></article>;
          })}
        </div></section>
        {posts.length > 0 && <section className="editorial-section"><div className="editorial-section-title"><h2>From our shops</h2><p>Updates and advice from the TICTECH team.</p></div><div className="editorial-card-grid">
          {posts.map((post) => { const product = products.find((item) => item.sku === post.sku); return <article className="editorial-card" key={post.slug}><Link href={`/blog/${post.slug}`} className="editorial-card-image">{product?.image ? <img src={product.image} alt={product.name} /> : <span>TICTECH shop news</span>}</Link><div><span>SHOP NEWS</span><h3><Link href={`/blog/${post.slug}`}>{post.title}</Link></h3><p>{post.body.slice(0, 180)}{post.body.length > 180 ? "…" : ""}</p><Link className="editorial-read-link" href={`/blog/${post.slug}`}>Read more →</Link></div></article>; })}
        </div></section>}
        <aside className="editorial-help"><div><h2>Still choosing?</h2><p>Check the product listing or ask a local shop about compatibility and collection.</p></div><Link href="/accessories">Browse the shop →</Link></aside>
      </main>
      <ShopFooter />
    </>
  );
}
