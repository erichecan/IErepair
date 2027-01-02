import Link from "next/link";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import { prisma } from "@/lib/prisma";
import { repairPath } from "@/lib/seo/registry";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return {
    title: "Phone, tablet and device repairs | Fonfix",
    description:
      "Book a repair with Fonfix. Choose a collection repair or reserve an appointment at one of our repair centres.",
  };
}

const locations = [
  { match: "cork", name: "Cork", address: "109 Oliver Plunkett St, T12 D623" },
  { match: "grafton", name: "Grafton Street", address: "48 Grafton Street, Dublin 2, D02 YN66" },
  { match: "blanchardstown", name: "Blanchardstown", address: "Unit 133, Blanchardstown Shopping Centre, D15 R9C1" },
  { match: "galway", name: "Galway", address: "Galway repair location" },
];

const devices = [
  { name: "Smartphones", image: "/fonfix/samsung-galaxy-s22.png", device: "smartphones", alt: "Smartphone" },
  { name: "Tablets", image: "/fonfix/huawei-tablet.png", device: "tablets-laptops", alt: "Tablet" },
  { name: "Laptops", image: "/fonfix/samsung-laptop.png", device: "tablets-laptops", alt: "Laptop" },
  { name: "Wearables", image: "/fonfix/huawei-watch.png", device: "wearables", alt: "Smartwatch" },
];

const trustItems = [
  { icon: "shield", title: "Manufacturer Approved", detail: "Apple, Samsung, Google, Xiaomi & more" },
  { icon: "technician", title: "Certified Technicians", detail: "Repairs carried out by trained specialists" },
  { icon: "rating", title: "2,000+ Google Reviews", detail: "Trusted by customers nationwide" },
  { icon: "collection", title: "Nationwide Repair Options", detail: "In-store, collection or drop-off" },
];

function TrustIcon({ name }: { name: string }) {
  if (name === "rating") return <span className="repairs-rating-icon" aria-hidden="true">★ <b>4.6</b></span>;
  if (name === "technician") return <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="23" cy="13" r="7" /><path d="M8 39c1-9 6-14 15-14 5 0 9 2 12 6m-3-10 4 3 5-1 3 5-3 4 1 5-5 3-4-3-5 1-3-5 3-4-1-5z" /></svg>;
  if (name === "collection") return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M3 13h25v23H3zm25 8h9l8 8v7H28zM9 41a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm27 0a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 19h17M3 25h12" /></svg>;
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3 40 9v12c0 11-7 19-16 24C15 40 8 32 8 21V9zM16 23l6 6 11-12" /></svg>;
}

export default async function Repairs() {
  const allShops = await prisma.merchant.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, city: true, address: true, images: true },
  });
  const shops = locations.map((location) => {
    const shop = allShops.find((candidate) =>
      `${candidate.name} ${candidate.city || ""}`.toLowerCase().includes(location.match),
    );
    return shop ? { ...location, shop } : null;
  }).filter((location) => location !== null);
  const repairModels = await prisma.deviceModel.findMany({
    where: { isActive: true, repairServices: { some: { isActive: true, merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } } } },
    select: { id: true, name: true, brand: { select: { name: true, slug: true } } },
    orderBy: [{ brand: { sortOrder: "asc" } }, { year: "desc" }, { name: "asc" }],
  });

  return (
    <>
      <ShopNav />
      <main className="fonfix-repairs-landing">
        <section className="repairs-offer" aria-label="Repair offer">
          <div className="repairs-offer-inner">
            <span className="repairs-offer-badge">LIMITED OFFER</span>
            <div className="repairs-offer-copy">
              <h2>Save up to <strong>10%</strong> on repairs.</h2>
              <p>Book online today and save on selected repairs.</p>
            </div>
            <Link href="/repair/booking">Book a Repair <span>→</span></Link>
          </div>
        </section>

        <section className="repairs-hero">
          <div className="repairs-hero-copy">
            <span className="repair-eyebrow">OFFICIAL BRAND APPROVED REPAIRS</span>
            <h1>Ireland’s leading<br />repair specialist<span>.</span></h1>
            <p>Expert repairs for phones, tablets and smartwatches. Arrange a collection or book an in-store repair. Genuine parts. Warranty protected.</p>
            <div className="repairs-hero-actions">
              <Link href="/repair/booking">Book a Collection Repair <b>→</b></Link>
              <Link className="dark" href="/repair/booking?mode=in_store">Book an In-Store Repair <b>→</b></Link>
            </div>
            <div className="repairs-hero-points"><span>Fast turnaround</span><span>Genuine parts</span><span>Warranty safe</span></div>
          </div>
          <div className="repairs-hero-art">
            <img src="/fonfix/apple-mobile.jpg" alt="Phone, tablet, laptop, watch and earbud devices" />
          </div>
        </section>

        <section className="repairs-trust" aria-label="Why choose Fonfix">
          {trustItems.map((item) => (
            <article key={item.title}>
              <TrustIcon name={item.icon} />
              <h2>{item.title}</h2>
              <p>{item.detail}</p>
            </article>
          ))}
        </section>

        <section className="repairs-devices">
          <header className="repairs-section-heading">
            <div><span className="repair-eyebrow">WE REPAIR</span><h2>All major devices<span>.</span></h2></div>
            <Link href="/repair/booking">View all repairs <b>→</b></Link>
          </header>
          <div className="repairs-device-grid">
            {devices.map((device) => (
              <article key={device.name}>
                <Link className="repairs-device-image" href={`/repair/booking?device=${device.device}`} aria-label={`Book a ${device.name.toLowerCase()} repair`}>
                  <img src={device.image} alt={device.alt} />
                </Link>
                <h3>{device.name}</h3>
                <Link className="repairs-pill-link" href={`/repair/booking?device=${device.device}`}>Book a Repair</Link>
              </article>
            ))}
          </div>
        </section>

        <section className="repairs-devices">
          <header className="repairs-section-heading">
            <div><span className="repair-eyebrow">LIVE SERVICE DIRECTORY</span><h2>Repair prices by model<span>.</span></h2></div>
            <Link href="/repair/booking">Book a repair <b>→</b></Link>
          </header>
          <div className="repairs-device-grid">
            {repairModels.map((model) => {
              const path = repairPath(model.brand.slug, model.name, "repairs", model.id, 1).split("/").slice(0, -1).join("/");
              return <article key={model.id}>
                <h3>{model.brand.name} {model.name}</h3>
                <Link className="repairs-pill-link" href={path}>See listed repairs and prices</Link>
              </article>;
            })}
          </div>
        </section>

        <section className="repairs-locations">
          <header className="repairs-section-heading">
            <div><span className="repair-eyebrow">VISIT US</span><h2>Book an In-Store Repair<span>.</span></h2><p>Choose your nearest location and reserve a repair appointment.</p></div>
            <Link href="/stores">View all locations <b>→</b></Link>
          </header>
          <div className="repairs-location-grid">
            {shops.map(({ name, address, shop }) => (
              <article key={shop.id}>
                {shop.images[0] ? <img src={shop.images[0]} alt={`${name} repair centre`} /> : <div className="repairs-location-placeholder">FONFIX</div>}
                <div className="repairs-location-body">
                  <h3><span aria-hidden="true">●</span>{name}</h3>
                  <p>{shop.address || address}</p>
                  <Link href={`/repair/booking?mode=in_store&merchantId=${shop.id}`}>Book {name.split(" ")[0]} <b>→</b></Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="repairs-warranty">
          <div className="repairs-warranty-inner">
            <div className="repairs-warranty-mark" aria-hidden="true"><svg viewBox="0 0 72 84"><path d="M36 4 64 15v22c0 19-12 33-28 43C20 70 8 56 8 37V15z" /><path d="m23 41 9 9 18-20" /></svg></div>
            <div>
              <span className="repair-eyebrow">IN-WARRANTY REPAIRS</span>
              <h2>Stop paying for repairs your warranty may already cover<span>.</span></h2>
              <p>If your device has a fault covered by the manufacturer’s warranty, Fónfix can carry out the repair <b>at no charge to you</b>, subject to warranty eligibility. As an authorised repair provider for leading brands, our certified technicians use approved repair processes and genuine parts.</p>
              <Link href="/pages/warranty-status">Check Your Warranty <b>→</b></Link>
              <ul><li>No repair charge for eligible warranty faults</li><li>Genuine manufacturer-approved parts</li><li>Certified authorised technicians</li></ul>
              <small>Warranty coverage and eligibility are determined by the device manufacturer. Accidental or physical damage may not be covered.</small>
            </div>
          </div>
        </section>
      </main>
      <ShopFooter />
    </>
  );
}
