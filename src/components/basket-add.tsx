"use client";

export default function Add({
  sku,
  buyNow = false,
}: {
  sku: string;
  buyNow?: boolean;
}) {
  return (
    <>
      <button
        onClick={() => {
          const cart = JSON.parse(localStorage.getItem("ie-basket") || "{}");
          cart[sku] = Math.min((cart[sku] || 0) + 1, 20);
          localStorage.setItem("ie-basket", JSON.stringify(cart));
          if (!buyNow) window.dispatchEvent(new Event("ie-add"));
          if (buyNow) location.assign("/cart");
        }}
      >
        {buyNow ? "Buy now" : "Add to basket"}
      </button>
    </>
  );
}
