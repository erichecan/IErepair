import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Locations from "@/components/shop-locations";
import Clock from "@/components/deal-clock";
import Cards from "@/components/shop-cards";
import { settings } from "@/lib/retail-settings";
import { fillShopItems, shopItems } from "@/lib/shop";
export const dynamic = "force-dynamic";
export default async function Deals() {
  const s = await settings();
  const active = s.campaign && Date.parse(s.ends) > Date.now();
  return (
    <>
      <ShopNav />
      <main className="local-shop">
        <section className="service-intro"><h1>Shop offers</h1><a href="/info/offers">How offers work →</a></section>
        {active ? (
          <>
            <h2>{s.campaign}</h2>
            <Clock ends={s.ends} />
            <p>
              Ends{" "}
              {new Date(s.ends).toLocaleString("en-IE", {
                timeZone: "Europe/Dublin",
              })}{" "}
              Irish time
            </p>
            <Cards
              items={fillShopItems(
                (await shopItems()).filter((p) => p.sku === s.featuredSku),
                5,
              )}
            />
          </>
        ) : (
          <p>No time-limited offer is running today.</p>
        )}
      <h2>Explore the collection</h2><Cards items={fillShopItems((await shopItems()).filter(p=>!active||p.sku!==s.featuredSku),4)}/><Locations/></main>
      <ShopFooter />
    </>
  );
}
