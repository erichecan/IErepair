"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ShopItem } from "@/lib/shop";

const slides = [
  [
    "Local shops",
    "Not just a website.",
    "A shop near you.",
    "New and used phones, tablets and laptops with warranty. Walk in and hold it in your hand first.",
    "Find a shop near you",
    "/stores",
  ],
  [
    "Trade in",
    "Trade in your old phone.",
    "Get a great price.",
    "Bring your old phone to your local shop and get a trade-in valuation from our team.",
    "Value my phone",
    "/trade-in",
  ],
  [
    "New year sale",
    "New year.",
    "New tech.",
    "Explore the latest phone offers and find a great deal at your local TICTECH shop.",
    "Shop the sale",
    "/deals",
  ],
  [
    "Checked & tested",
    "Checked. Tested.",
    "Ready to go.",
    "Shop quality phones and laptops that have been checked and tested before sale.",
    "Shop checked tech",
    "/phones",
  ],
];
export function Showcase({ images = [], photos = [] }: { images?: string[]; photos?: string[] }) {
  const [index, setIndex] = useState(0);
  const [tag, defaultTitle, accent, defaultDescription, defaultAction, defaultPath] = slides[index];
  const title = defaultTitle;
  const description = defaultDescription;
  const action = defaultAction;
  const path = defaultPath;
  return (
    <section className={`showcase${index === 0 ? " showcase-local" : ""}`}>
      {index > 0 && images[index - 1] && <img className="showcase-background" src={images[index - 1]} alt="" aria-hidden="true" />}
      <div aria-live="polite">
        <small>{tag}</small>
        <h1>{title} <em>{accent}</em></h1>
        <p>{description}</p>
        <Link href={path}>{action} ↗</Link>
      </div>
      {index === 0 && photos.length >= 3 ? (
        <div className="shop-photo-collage" aria-label="TICTECH local shop exteriors">
          {photos.slice(0, 3).map((src, photoIndex) => (
            <img key={src} src={src} alt={`TICTECH shop ${photoIndex + 1}`} />
          ))}
        </div>
      ) : index > 0 && !images[index - 1] ? (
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
      ) : null}
      <div className="slide-controls">
        <button
          aria-label="Previous slide"
          onClick={() => setIndex((index + slides.length - 1) % slides.length)}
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
          onClick={() => setIndex((index + 1) % slides.length)}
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
        aria-label="Cart"
        onClick={() => window.dispatchEvent(new Event("ie-add"))}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.5L22 8H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>
        <span>{count}</span>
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
