import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "TICTECH stores | Find your local shop",
  description: "Visit a TICTECH local shop for phones, repairs, accessories and online order collection.",
  icons: { icon: "/tictech-logo.png" },
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const STORE_PHOTOS = [
  "/shops/tictech-storefront.jpg",
  "/shops/tictech-storefront-2.jpg",
  "/shops/tictech-storefront-3.png",
];

type StoreHour = {
  dayOfWeek: number;
  openTime: string | null;
  closeTime: string | null;
  isClosed: boolean;
};

function clock(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;
  const period = hour >= 12 ? "pm" : "am";
  return `${hour % 12 || 12}.${String(minute).padStart(2, "0")}${period}`;
}

function weeklyHours(hours: StoreHour[]) {
  const byDay = new Map(hours.map((hour) => [hour.dayOfWeek, hour]));
  const groups: { days: number[]; signature: string; text: string }[] = [];
  for (const day of WEEK_ORDER) {
    const hour = byDay.get(day);
    const signature = !hour || hour.isClosed || !hour.openTime || !hour.closeTime
      ? "closed"
      : `${hour.openTime}-${hour.closeTime}`;
    const previous = groups[groups.length - 1];
    if (previous?.signature === signature) previous.days.push(day);
    else {
      const text = signature === "closed" ? "Closed" : `${clock(hour!.openTime!)}–${clock(hour!.closeTime!)}`;
      groups.push({ days: [day], signature, text });
    }
  }
  return groups.map(({ days, text }) => {
    const first = DAY_NAMES[days[0]];
    const last = DAY_NAMES[days[days.length - 1]];
    return `${days.length > 1 ? `${first}–${last}` : first} ${text}`;
  }).join(" · ");
}

function openStatus(hours: StoreHour[], day: number, time: string) {
  const today = hours.find((hour) => hour.dayOfWeek === day);
  if (today?.openTime && today.closeTime && !today.isClosed) {
    if (time >= today.openTime && time < today.closeTime) return `Open now · until ${clock(today.closeTime)}`;
    if (time < today.openTime) return `Closed now · opens ${clock(today.openTime)}`;
  }
  for (let offset = 1; offset <= 7; offset++) {
    const nextDay = (day + offset) % 7;
    const next = hours.find((hour) => hour.dayOfWeek === nextDay);
    if (next?.openTime && !next.isClosed) {
      return `Closed now · opens ${DAY_NAMES[nextDay]} ${clock(next.openTime)}`;
    }
  }
  return "Opening hours to be confirmed";
}

function storeTitle(name: string, city: string | null) {
  const title = name.replace(/^tictech\s*/i, "").trim();
  return title || city || name;
}

export default async function Shops() {
  const merchants = await prisma.merchant.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      address: true,
      city: true,
      phone: true,
      whatsapp: true,
      images: true,
      mapUrl: true,
      merchantHours: { orderBy: { dayOfWeek: "asc" } },
    },
  });
  const preferredOrder = ["sundrive", "cabra", "crumlin"];
  const shops = [...merchants]
    .sort((a, b) => {
      const indexA = preferredOrder.findIndex((name) => `${a.name} ${a.city || ""}`.toLowerCase().includes(name));
      const indexB = preferredOrder.findIndex((name) => `${b.name} ${b.city || ""}`.toLowerCase().includes(name));
      return (indexA < 0 ? preferredOrder.length : indexA) - (indexB < 0 ? preferredOrder.length : indexB);
    })
    .slice(0, 3);
  const dayName = new Date().toLocaleDateString("en-IE", { weekday: "short", timeZone: "Europe/Dublin" });
  const today = DAY_NAMES.indexOf(dayName);
  const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Dublin" });

  return (
    <>
      <ShopNav />
      <main className="stores-page">
        <section className="stores-showcase" aria-labelledby="stores-heading">
          <div className="stores-showcase-inner">
            <header className="stores-intro">
              <span>TICTECH STORES</span>
              <h1 id="stores-heading">Our <em>shops</em></h1>
              <p>Try a phone in person, get a repair while you wait, trade in your old phone or collect your online order locally.</p>
            </header>
            <div className="stores-card-grid">
              {shops.map((shop, index) => {
                const name = storeTitle(shop.name, shop.city);
                const detailHref = `/stores/${shop.id}`;
                const address = shop.address || shop.city || "Address to be confirmed";
                const directionsHref = shop.mapUrl || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.name} ${address}`)}`;
                const whatsappNumber = shop.whatsapp || shop.phone;
                const photo = shop.images[0] || STORE_PHOTOS[index % STORE_PHOTOS.length];
                const cityLabel = (shop.city || "Ireland").replace(/^co\.\s*/i, "").toUpperCase();
                const hasHours = shop.merchantHours.some((hour) => hour.openTime || hour.closeTime);
                const status = hasHours ? openStatus(shop.merchantHours, today, time) : "Opening hours to be confirmed";
                return (
                  <article className="stores-card" key={shop.id}>
                    <Link className="stores-card-photo" href={detailHref} aria-label={`Visit ${name} store page`}>
                      <img src={photo} alt={`${name} TICTECH storefront`} />
                      <span className={`stores-open-status${status.startsWith("Open now") ? " is-open" : ""}`}>
                        <i aria-hidden="true" />{status}
                      </span>
                    </Link>
                    <div className="stores-card-body">
                      <div className="stores-card-heading">
                        <div><small>CO. {cityLabel}</small><h2><Link href={detailHref}>{name}</Link></h2></div>
                        <Link className="stores-card-arrow" href={detailHref} aria-label={`Visit the ${name} page`}>→</Link>
                      </div>
                      <ul className="stores-card-details">
                        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/></svg><span>{address}</span></li>
                        <li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>{weeklyHours(shop.merchantHours) || "Hours to be confirmed"}</span></li>
                        {shop.phone && <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.8 9.1 3l2.1 4.7-1.8 1.5a14.4 14.4 0 0 0 5.4 5.4l1.5-1.8 4.7 2.1-.8 2.5a2.5 2.5 0 0 1-2.7 1.7A16.5 16.5 0 0 1 4.9 6.5a2.5 2.5 0 0 1 1.7-2.7Z"/></svg><a href={`tel:${shop.phone}`}>{shop.phone}</a></li>}
                      </ul>
                      <div className="stores-card-actions">
                        <a className="stores-directions" href={directionsHref} target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/></svg>Directions</a>
                        {shop.phone && <a className="stores-call" href={`tel:${shop.phone}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.8 9.1 3l2.1 4.7-1.8 1.5a14.4 14.4 0 0 0 5.4 5.4l1.5-1.8 4.7 2.1-.8 2.5a2.5 2.5 0 0 1-2.7 1.7A16.5 16.5 0 0 1 4.9 6.5a2.5 2.5 0 0 1 1.7-2.7Z"/></svg>Call</a>}
                      </div>
                      {whatsappNumber && <a className="stores-whatsapp" href={`https://wa.me/${whatsappNumber.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>}
                      <Link className="stores-visit-link" href={detailHref}>Visit the {name} page →</Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        <section className="stores-benefits" aria-label="Shop local benefits">
          <article><h2>Phones you can hold first</h2><p>Phones are on display to try before you buy.</p></article>
          <article><h2>Repairs while you wait</h2><p>Most screens and batteries are done the same day. <Link href="/repairs">Repair services</Link></p></article>
          <article><h2>Click &amp; collect</h2><p>Order online and collect free from any shop.</p></article>
          <article><h2>Trade in</h2><p>Bring your old phone for a price on the spot. <Link href="/trade-in">Sell your phone</Link></p></article>
        </section>
      </main>
      <ShopFooter />
    </>
  );
}
