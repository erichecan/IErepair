import Link from "next/link";
import { money, type ShopItem } from "@/lib/shop";
import Add from "./basket-add";
export default function Cards({ items }: { items: ShopItem[] }) {
  return (
    <div className="shop-grid">
      {items.map((p, index) => {
        const offers = p.offers.filter((o) => o.available > 0);
        return (
          <article className="product-card" key={`${p.sku}-${index}`}>
            <Link className="product-card-link" href={"/accessories/" + p.sku}>
              <span className="product-card-image">
                {p.image ? (
                  <img src={p.image} alt={p.name} width={240} height={240} />
                ) : (
                  <span className="product-image-empty">TICTECH</span>
                )}
              </span>
              <b>{p.name}</b>
              <span className="product-card-price">
                {offers.length
                  ? money(Math.min(...offers.map((o) => o.cents)))
                  : "Check back for availability"}
              </span>
            </Link>
            {offers.length > 0 ? (
              <Add sku={p.sku} />
            ) : (
              <Link className="product-card-cta" href={"/accessories/" + p.sku}>
                Check availability
              </Link>
            )}
          </article>
        );
      })}
    </div>
  );
}
