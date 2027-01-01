import Link from "next/link";
import { settings } from "@/lib/retail-settings";
import { BasketDrawer } from "./shop-interactions";
const groups = [
  [
    ["Phones", "/phones"],
    ["Trade in", "/trade-in"],
    ["Student offers", "/students"],
    ["Deals", "/deals"],
    ["Track order", "/order?track=1"],
  ],
  [
    ["Accessories", "/accessories"],
    ["Charging", "/collections/charging"],
    ["Audio", "/collections/audio"],
    ["Electronic gifts", "/collections/electronic-gifts"],
  ],
  [
    ["Repair", "/repairs"],
    ["Book a repair", "/repair/booking"],
    ["Repair tracker", "/account/bookings"],
  ],
  [
    ["Shops", "/shops"],
    ["Business", "/help/business"],
    ["Aftercare", "/help/aftercare"],
    ["Buying guides", "/blog"],
  ],
];
export default async function ShopNav() {
  const s = await settings();
  return (
    <>
      {s.banner && <div className="notice">{s.banner}</div>}
      <header className="retail-header">
        <div className="retail-row">
          <Link href="/" className="wordmark" aria-label="TICTECH home">
            <img src="/tictech-logo.png" alt="TICTECH — Your local tech & vapes specialist" />
          </Link>
          <Link href="/deals" className="deal-link">
            Deals
          </Link>
          <details className="mega">
            <summary>
              Shop <b>⌄</b>
            </summary>
            <section>
              <form className="mobile-find" action="/search">
                <input
                  name="q"
                  placeholder="Search products"
                  aria-label="Find products"
                />
                <button>Search</button>
              </form>
              {groups.map((g) => (
                <div key={g[0][0]}>
                  {g.map(([text, path]) => (
                    <Link key={path} href={path}>
                      {text}
                    </Link>
                  ))}
                </div>
              ))}
              <Link href="/stores">Find your collection shop →</Link>
            </section>
          </details>
          <nav>
            {[
              ["Phones", "/phones"],
              ["Accessories", "/accessories"],
              ["Repairs", "/repairs"],
              ["Stores", "/stores"],
              ["Sell", "/trade-in"],
            ].map(([label, path]) => (
              <Link key={path} href={path}>
                {label}
              </Link>
            ))}
          </nav>
          <form action="/search">
            <input
              name="q"
              aria-label="Search products"
              placeholder="Search tech"
            />
            <button aria-label="Search">↗</button>
          </form>
          <Link className="track" href="/order?track=1">
            Track order
          </Link>
          <BasketDrawer />
        </div>
        {s.whatsapp && (
          <a
            className="chat-shop"
            href={
              "https://wa.me/" +
              s.whatsapp +
              "?text=Hello%2C%20I%20have%20a%20question"
            }
          >
            WhatsApp
          </a>
        )}
      </header>
    </>
  );
}
