"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { ShopItem } from "@/lib/shop";
import { checkout } from "./actions";
export default function Basket({
  items,
  rates,
  deliveryEnabled,
  mode = "checkout",
}: {
  items: ShopItem[];
  rates: {
    standard: number;
    express: number;
    freeAt: number;
    giftAt: number;
    giftActive: boolean;
    code: string;
    percent: number;
  };
  deliveryEnabled: boolean;
  mode?: "review" | "checkout";
}) {
  const [method, setMethod] = useState("collect"),
    [benefit, setBenefit] = useState("");
  const delivery = method !== "collect";
  const [cart, setCart] = useState<Record<string, number>>({}),
    [shop, setShop] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setCart(JSON.parse(localStorage.getItem("ie-basket") || "{}"));
  }, []);
  function change(sku: string, qty: number) {
    const next = { ...cart };
    if (qty) next[sku] = qty;
    else delete next[sku];
    setCart(next);
    localStorage.setItem("ie-basket", JSON.stringify(next));
    sessionStorage.removeItem("ie-checkout");
  }
  const products = items.filter((p) => cart[p.sku]);
  const shops =
    products[0]?.offers.filter((o) =>
      products.every((p) =>
        p.offers.some(
          (a) => a.shopId === o.shopId && a.available >= cart[p.sku],
        ),
      ),
    ) || [];
  const selected = shops.find((o) => o.shopId === shop) || shops[0];
  const lines = selected
    ? products.map((p) => {
        const o = p.offers.find((a) => a.shopId === selected.shopId)!;
        return { offer: o.id, cents: o.cents, qty: cart[p.sku] };
      })
    : [];
  const subtotal = lines.reduce((sum, l) => sum + l.cents * l.qty, 0);
  const estimateSubtotal = Object.entries(cart).reduce((sum, [sku, qty]) => {
    const product = items.find((item) => item.sku === sku);
    const lowest = product?.offers
      .filter((offer) => offer.available >= qty)
      .reduce((price, offer) => Math.min(price, offer.cents), Infinity);
    return sum + (lowest && Number.isFinite(lowest) ? lowest * qty : 0);
  }, 0);
  const discount =
    benefit && benefit === rates.code
      ? Math.round((subtotal * rates.percent) / 100)
      : 0;
  const fee =
    method === "express"
      ? rates.express
      : delivery && subtotal - discount < rates.freeAt
        ? rates.standard
        : 0;
  const eligibleGift =
    rates.giftActive &&
    products.some(
      (p, i) =>
        ["phones", "smartphones", "new-phones"].includes(p.categorySlug) &&
        lines[i]?.cents >= rates.giftAt,
    );
  if (!Object.keys(cart).length)
    return (
      <section className="fonfix-empty-cart">
        <span aria-hidden="true">▱</span>
        <h2>There are no items in your cart.</h2>
        <p>Choose a device and repair to get started.</p>
        <Link href="/repair/booking">Choose your repair option →</Link>
      </section>
    );
  if (mode === "review")
    return (
      <section className="basket-review">
        <div className="basket-review-items">
          {Object.entries(cart).map(([sku, qty]) => {
            const product = items.find((item) => item.sku === sku);
            const offerPrices = product?.offers.filter((offer) => offer.available > 0).map((offer) => offer.cents) ?? [];
            return (
              <article className="basket-review-item" key={sku}>
                {product?.image ? <img src={product.image} alt={product.name} /> : <div className="basket-review-image">FONFIX</div>}
                <div className="basket-review-product">
                  <Link href={product ? `/accessories/${product.sku}` : "/accessories"}>{product?.name ?? "Unavailable product"}</Link>
                  <small>{offerPrices.length ? `From €${(Math.min(...offerPrices) / 100).toFixed(2)}` : "Check availability with a shop"}</small>
                </div>
                <label>Qty <input type="number" value={qty} min={1} max={20} onChange={(event) => change(sku, Math.min(20, Math.max(1, Number(event.target.value) || 1)))} /></label>
                <button type="button" className="basket-remove" onClick={() => change(sku, 0)}>Remove</button>
              </article>
            );
          })}
        </div>
        <aside className="cart-summary">
          <h2>Order summary</h2>
          <p>{Object.keys(cart).length} items · {shops.length ? "Available from a local shop" : "Shop availability needs checking"}</p>
          <p>Estimated subtotal from €{(estimateSubtotal / 100).toFixed(2)}</p>
          <Link className="basket-checkout-button" href="/order">Continue to checkout →</Link>
          <Link className="basket-continue" href="/accessories">Continue shopping</Link>
        </aside>
      </section>
    );
  return (
    <>
      <aside className="cart-summary">
        <h2>Order summary</h2>
        {Object.entries(cart).map(([sku, qty]) => (
          <section key={sku}>
            <b>
              {items.find((p) => p.sku === sku)?.name || "Unavailable product"}
            </b>
            <label>
              Quantity{" "}
              <input
                type="number"
                value={qty}
                min={1}
                max={20}
                onChange={(e) =>
                  change(
                    sku,
                    Math.min(20, Math.max(1, Number(e.target.value) || 1)),
                  )
                }
              />
            </label>
            <button onClick={() => change(sku, 0)}>Remove</button>
          </section>
        ))}
        <p>Subtotal €{(subtotal / 100).toFixed(2)}</p>
        <p>Delivery €{(fee / 100).toFixed(2)}</p>
        <strong>Total €{((subtotal - discount + fee) / 100).toFixed(2)}</strong>
      </aside>
      {selected && products.length === Object.keys(cart).length ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            const data = new FormData(e.currentTarget);
            const key = JSON.stringify([
              selected.shopId,
              lines,
              method,
              benefit,
              data.get("address"),
              data.get("email"),
              data.get("customer"),
            ]);
            const previous = JSON.parse(
              sessionStorage.getItem("ie-checkout") || "null",
            );
            const ref =
              previous?.key === key ? previous.ref : crypto.randomUUID();
            sessionStorage.setItem("ie-checkout", JSON.stringify({ key, ref }));
            try {
              const result = await checkout(
                ref,
                selected.shopId,
                String(data.get("customer")),
                String(data.get("email")),
                lines,
                String(data.get("address") || ""),
                method,
                benefit,
                delivery || data.get("payment") === "online",
                subtotal - discount + fee,
              );
              if (result.reference) {
                localStorage.removeItem("ie-basket");
                sessionStorage.removeItem("ie-checkout");
                location.assign(result.paymentUrl || "/order?ref=" + ref);
              } else setError(result.error || "Please retry.");
            } catch {
              setError("Connection interrupted. Retry to confirm your order.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Collection shop{" "}
            <select
              value={selected.shopId}
              onChange={(e) => setShop(Number(e.target.value))}
            >
              {shops.map((o) => (
                <option key={o.id} value={o.shopId}>
                  {o.shop}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="fulfilment-options">
            <legend>How would you like to receive your order?</legend>
            <label className={method === "collect" ? "fulfilment-option selected" : "fulfilment-option"}>
              <input type="radio" name="fulfilment" value="collect" checked={method === "collect"} onChange={() => setMethod("collect")} />
              <span><b>Collect in store</b><small>Free · pay at your selected shop or online</small></span>
            </label>
            {deliveryEnabled && (
              <>
                <label className={method === "standard" ? "fulfilment-option selected" : "fulfilment-option"}>
                  <input type="radio" name="fulfilment" value="standard" checked={method === "standard"} onChange={() => setMethod("standard")} />
                  <span><b>Standard delivery</b><small>€{(rates.standard / 100).toFixed(2)} · free over €{(rates.freeAt / 100).toFixed(2)}</small></span>
                </label>
                <label className={method === "express" ? "fulfilment-option selected" : "fulfilment-option"}>
                  <input type="radio" name="fulfilment" value="express" checked={method === "express"} onChange={() => setMethod("express")} />
                  <span><b>Express delivery</b><small>€{(rates.express / 100).toFixed(2)}</small></span>
                </label>
              </>
            )}
          </fieldset>
          {deliveryEnabled && !delivery && (
            <label>
              Payment
              <select name="payment">
                <option value="store">Pay in store</option>
                <option value="online">Pay online</option>
              </select>
            </label>
          )}
          {eligibleGift && (
            <label>
              Gift pack
              <select
                value={
                  ["Protection", "Audio", "Power"].includes(benefit)
                    ? benefit
                    : ""
                }
                onChange={(e) => setBenefit(e.target.value)}
              >
                <option value="">No gift</option>
                {["Protection", "Audio", "Power"].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            One promotional code or gift per order
            <input
              value={benefit}
              onChange={(e) => setBenefit(e.target.value)}
              maxLength={50}
            />
          </label>
          {delivery && (
            <label>
              Irish delivery address including Eircode
              <input name="address" required minLength={10} maxLength={500} />
            </label>
          )}
          <p>
            Total €{((subtotal - discount + fee) / 100).toFixed(2)} ·{" "}
            {delivery
              ? "Pay securely online to complete the delivery order."
              : "Pay at collection. Wait for ready status before travelling."}
          </p>
          <label>
            Name <input name="customer" required maxLength={100} />
          </label>
          <label>
            Email <input name="email" type="email" required maxLength={254} />
          </label>
          <button disabled={busy}>
            {busy
              ? "Reserving…"
              : delivery
                ? "Request delivery"
                : "Reserve for collection"}
          </button>
        </form>
      ) : (
        <p>
          No shop can currently supply this whole basket. Reduce quantities or
          remove an item.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
