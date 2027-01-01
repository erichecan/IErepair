import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Promises from "@/components/shop-promises";
import Cards from "@/components/shop-cards";
import { Gallery, BuyBar } from "@/components/shop-interactions";
import Add from "@/components/basket-add";
import { fillShopItems, shopItems, money } from "@/lib/shop";
export const dynamic = "force-dynamic";
const find = cache(
  async (sku: string) =>
    (await shopItems()).find((p) => p.sku === sku) ?? notFound(),
);
type Props = { params: Promise<{ sku: string }> };
export async function generateMetadata({ params }: Props) {
  const p = await find((await params).sku);
  return {
    title: p.name + " | TICTECH",
    robots: { index: p.offers.some((o) => o.available > 0) },
  };
}
export default async function Product({ params }: Props) {
  const p = await find((await params).sku),
    offers = p.offers.filter((o) => o.available > 0),
    allItems = await shopItems(),
    related = allItems.filter((i) => i.sku !== p.sku && i.category === p.category);
  return (
    <>
      <ShopNav />
      <main className="local-shop">
        <Link href="/accessories">Shop</Link> / {p.category}
        <section className="product-layout">
          {p.images.length > 0 && <Gallery images={p.images} name={p.name} />}
          <div>
            <small>
              {p.brand} · {p.sku}
            </small>
            <h1>{p.name}</h1>
            {offers.length > 0 && (
              <strong className="price">
                {money(Math.min(...offers.map((o) => o.cents)))}
              </strong>
            )}
            <p>{p.description}</p>
            {p.variant && (
              <>
                <div className="product-variant-block">
                  <strong>Available option</strong>
                  <div className="product-variant-chips">
                    <span aria-current="true">{[p.variant.colour, p.variant.storage, p.variant.condition].filter(Boolean).join(" · ")}</span>
                    {allItems.filter((i) => i.variant?.family && i.variant.family === p.variant?.family && i.sku !== p.sku).map((i) => (
                      <Link key={i.sku} href={`/accessories/${encodeURIComponent(i.sku)}`}>
                        {[i.variant?.colour, i.variant?.storage, i.variant?.condition].filter(Boolean).join(" · ")}
                      </Link>
                    ))}
                  </div>
                </div>
                <p>
                  {p.variant.battery != null &&
                    "Battery health " + p.variant.battery + "%"}{" "}
                  {p.variant.warranty != null &&
                    " · " + p.variant.warranty + " months warranty"}
                </p>
                <p>{p.variant.specs}</p>
                <p>
                  {p.variant.contents && "In the box: " + p.variant.contents}
                </p>
              </>
            )}
            <div className="purchase">
              {offers.length ? (
                <>
                  <Add sku={p.sku} />
                  <Add sku={p.sku} buyNow />
                </>
              ) : (
                <p>Currently unavailable for collection.</p>
              )}
            </div>
            <div className="product-collection-promise">
              <b>Free collection from a local shop</b>
              <span>Choose a shop below. The shop confirms the collection time after receiving your request.</span>
              <a href="#collection-availability">Check shop availability ↓</a>
            </div>
            <div className="product-review-status"><span aria-label="No product rating available">☆☆☆☆☆</span><span>No verified product reviews yet</span></div>
            <details open id="collection-availability" className="product-stock-panel">
              <summary>Collection availability by shop</summary>
              {offers.length ? offers.map((o) => (
                <p key={o.id}>
                  <b>{o.shop}</b> · {money(o.cents)} · {o.available} in stock
                </p>
              )) : <p>No shop currently reports stock for this item.</p>}
              <small>Place a collection request and wait for the shop’s ready confirmation before travelling.</small>
            </details>
          </div>
        </section>
        <Promises />
        <h2>Product details</h2>
        <p>
          Model reference {p.sku} · {p.category}
        </p>
        <details>
          <summary>How do I collect this product?</summary>
          <p>Choose a shop that has the item available, submit your collection request, and wait for that shop to confirm it is ready before travelling.</p>
        </details>
        <h2>You might also like</h2>
        <Cards
          items={fillShopItems(related.length ? related : allItems.filter((i) => i.sku !== p.sku), 4)}
        />
        {offers.length > 0 && (
          <BuyBar>
            <b>{p.name}</b>
            <span>{money(Math.min(...offers.map((o) => o.cents)))}</span>
            <Add sku={p.sku} />
          </BuyBar>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Product",
              name: p.name,
              sku: p.sku,
              image: p.image,
              offers: offers.map((o) => ({
                "@type": "Offer",
                price: o.cents / 100,
                priceCurrency: "EUR",
                availability: "https://schema.org/InStock",
                seller: { "@type": "Organization", name: o.shop },
              })),
            }).replace(/</g, "\\u003c"),
          }}
        />
      </main>
      <ShopFooter />
    </>
  );
}
