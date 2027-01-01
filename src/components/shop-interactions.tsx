"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ShopItem } from "@/lib/shop";

const slides = [
  [
    "Trade in",
    "Give your old phone",
    "a new purpose.",
    "Get an estimate in minutes and bring your phone to your local shop for a final valuation.",
    "Value my phone",
    "/trade-in",
  ],
  [
    "In-store service",
    "Cracked screen?",
    "Let’s fix it.",
    "Choose a device and a repair, then request a time at your preferred shop.",
    "Book a repair",
    "/repair/booking",
  ],
  [
    "Local collection",
    "Find your tech",
    "close to home.",
    "Check availability at your local shop before you travel.",
    "Find your shop",
    "/stores",
  ],
];
export function Showcase({ photo, content = {} }: { photo?: string; content?: { title?: string; subtitle?: string; imageUrl?: string; ctaText?: string; ctaUrl?: string } }) {
  const [index, setIndex] = useState(0);
  const [tag, defaultTitle, accent, defaultDescription, defaultAction, defaultPath] = slides[index];
  const title = index === 0 ? (content.title || defaultTitle) : defaultTitle;
  const description = index === 0 ? (content.subtitle || defaultDescription) : defaultDescription;
  const action = index === 0 ? (content.ctaText || defaultAction) : defaultAction;
  const path = index === 0 && content.ctaUrl && (content.ctaUrl.startsWith("/") || content.ctaUrl.startsWith("https://")) ? content.ctaUrl : defaultPath;
  const image = index === 0 ? content.imageUrl : index === 2 ? photo : undefined;
  return (
    <section className="showcase">
      <div aria-live="polite">
        <small>{tag}</small>
        <h1>{index === 0 && content.title ? title : <>{title} <em>{accent}</em></>}</h1>
        <p>{description}</p>
        <Link href={path}>{action} ↗</Link>
      </div>
      {image ? (
        <img className="shop-photo" src={image} alt={index === 0 ? title : "Shop exterior"} />
      ) : (
        <div className="handsets" aria-hidden>
          <div className="handset rear">
            <i />
            <i />
            <i />
          </div>
          <div className="handset screen">
            <i />
          </div>
        </div>
      )}
      <div className="slide-controls">
        <button
          aria-label="Previous slide"
          onClick={() => setIndex((index + 2) % 3)}
        >
          ←
        </button>
        {slides.map(([label], i) => (
          <button
            key={label}
            aria-label={label}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          />
        ))}
        <button
          aria-label="Next slide"
          onClick={() => setIndex((index + 1) % 3)}
        >
          →
        </button>
      </div>
    </section>
  );
}
export function BasketDrawer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [items, setItems] = useState<ShopItem[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    function sync() {
      setCart(JSON.parse(localStorage.getItem("ie-basket") || "{}"));
    }
    async function open() {
      sync();
      dialog.current?.showModal();
      setError(false);
      try {
        const response = await fetch("/api/catalog", { cache: "no-store" });
        if (!response.ok) throw Error();
        setItems((await response.json()).items);
      } catch {
        setError(true);
      }
    }
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("ie-add", open);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("ie-add", open);
    };
  }, []);
  function change(sku: string, qty: number) {
    const next = { ...cart };
    if (qty > 0) next[sku] = Math.min(20, qty);
    else delete next[sku];
    localStorage.setItem("ie-basket", JSON.stringify(next));
    setCart(next);
  }
  const rows = items.filter((p) => cart[p.sku]);
  const total = rows.reduce(
    (sum, p) =>
      sum +
      cart[p.sku] *
        Math.min(
          ...p.offers.filter((o) => o.available > 0).map((o) => o.cents),
        ),
    0,
  );
  const count = Object.values(cart).reduce((sum, n) => sum + n, 0);
  return (
    <>
      <button
        className="basket-icon"
        onClick={() => window.dispatchEvent(new Event("ie-add"))}
      >
        Basket · {count}
      </button>
      <dialog
        className="cart-drawer"
        ref={dialog}
        onClick={(e) => {
          if (e.clientX < e.currentTarget.getBoundingClientRect().left)
            e.currentTarget.close();
        }}
      >
        <header>
          <b>Your basket</b>
          <button
            aria-label="Close basket"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </header>
        {!count && <p>Your basket is empty.</p>}
        {error && <p>Open checkout to refresh availability.</p>}
        {rows.map((p) => (
          <article key={p.sku}>
            {p.image && <img width={80} alt="" src={p.image} />}
            <div>
              <strong>{p.name}</strong>
              <div>
                <button
                  aria-label="Reduce quantity"
                  onClick={() => change(p.sku, cart[p.sku] - 1)}
                >
                  −
                </button>
                {cart[p.sku]}
                <button
                  aria-label="Increase quantity"
                  onClick={() => change(p.sku, cart[p.sku] + 1)}
                >
                  +
                </button>
                <button onClick={() => change(p.sku, 0)}>Remove</button>
              </div>
            </div>
          </article>
        ))}
        {count > 0 && (
          <footer>
            {Number.isFinite(total) &&
              rows.length === Object.keys(cart).length && (
                <b>Subtotal from €{(total / 100).toFixed(2)}</b>
              )}
            <a href="/cart" aria-label="Review your basket">
              Review basket →
            </a>
          </footer>
        )}
      </dialog>
    </>
  );
}
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="item-gallery">
      <aside>
        {images.map((url, i) => (
          <button
            key={url}
            aria-label={"Show image " + (i + 1)}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            <img src={url} alt="" />
          </button>
        ))}
      </aside>
      <img src={images[index]} alt={name} />
    </div>
  );
}
export function Sort({ value }: { value: string }) {
  return (
    <select
      aria-label="Sort"
      value={value}
      onChange={(e) => {
        const url = new URL(location.href);
        url.searchParams.set("sort", e.target.value);
        url.searchParams.delete("page");
        location.assign(url.href);
      }}
    >
      <option value="">Recommended</option>
      <option value="price-asc">Price low to high</option>
      <option value="price-desc">Price high to low</option>
    </select>
  );
}
export function BuyBar({ children }: { children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const anchor = document.querySelector(".purchase");
    if (!anchor) return;
    const observer = new IntersectionObserver(([entry]) =>
      setShow(entry.boundingClientRect.bottom < 0),
    );
    observer.observe(anchor);
    return () => observer.disconnect();
  }, []);
  return show ? <div className="sticky-buy">{children}</div> : null;
}
