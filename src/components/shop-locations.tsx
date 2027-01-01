import Link from "next/link";
import { prisma } from "@/lib/prisma";
export default async function Locations({
  variant = "default",
  photos = [],
}: {
  variant?: "default" | "home";
  photos?: string[];
}) {
  const stores = await prisma.merchant.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      address: true,
      phone: true,
      eircode: true,
      contactEmail: true,
      whatsapp: true,
      images: true,
      mapUrl: true,
      merchantHours: { orderBy: { dayOfWeek: "asc" } },
    },
  });
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const now = new Date(),
    weekday = day.indexOf(
      now.toLocaleDateString("en-IE", {
        weekday: "short",
        timeZone: "Europe/Dublin",
      }),
    ),
    time = now.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Dublin",
    });
  return (
    <div className={`shop-grid${variant === "home" ? " home-location-grid" : ""}`}>
      {stores.map((s, index) => {
        const h = s.merchantHours.find((h) => h.dayOfWeek === weekday);
        const preview = /preview|to be confirmed|tbc/i.test([s.name, s.address || ""].join(" "));
        const openNow = Boolean(h?.openTime && h.closeTime && !h.isClosed && time >= h.openTime && time < h.closeTime);
        const formatClock = (value: string | null | undefined) => {
          if (!value) return "";
          const [hour, minute] = value.split(":").map(Number);
          if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;
          const period = hour >= 12 ? "pm" : "am";
          return `${hour % 12 || 12}:${String(minute).padStart(2, "0")}${period}`;
        };
        const homeHours = preview
          ? "Opening hours to be confirmed"
          : h?.openTime && h.closeTime && !h.isClosed
            ? openNow
              ? `Open now · until ${formatClock(h.closeTime)}`
              : `Closed now · opens ${formatClock(h.openTime)}`
            : h
              ? "Closed today"
              : "Hours to be confirmed";
        const mapHref = s.mapUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.address || "");
        return (
          <article key={s.id} className={`location-card${variant === "home" ? " home-location-card" : ""}`}>
            {variant === "home" ? (
              <>
                <img className="home-location-photo" src={s.images[0] || photos[index % Math.max(photos.length, 1)] || "/shops/tictech-storefront.jpg"} alt={`${s.name} shop exterior`} />
                <div className="home-location-info">
                  <h3><Link href={"/stores/" + s.id}>{s.name}</Link></h3>
                  <p className={`home-location-hours${openNow ? " is-open" : " is-closed"}`}><span aria-hidden="true" />{homeHours}</p>
                  <p className="home-location-address">{s.address || "Address to be confirmed"}</p>
                  <div className="home-location-actions">
                    {s.phone && <a href={"tel:" + s.phone} aria-label={`Call ${s.name} at ${s.phone}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.8 9.1 3l2.1 4.7-1.8 1.5a14.4 14.4 0 0 0 5.4 5.4l1.5-1.8 4.7 2.1-.8 2.5a2.5 2.5 0 0 1-2.7 1.7A16.5 16.5 0 0 1 4.9 6.5a2.5 2.5 0 0 1 1.7-2.7Z" /></svg>{s.phone}</a>}
                    {s.address && !s.address.startsWith("Preview") && <a href={mapHref} target="_blank" rel="noreferrer" aria-label={`Directions to ${s.name}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.3" /></svg>Directions</a>}
                  </div>
                </div>
              </>
            ) : (
              <>
            {preview && <span className="store-preview-badge">Preview details · awaiting confirmation</span>}
            {s.images[0] && <img src={s.images[0]} alt={s.name} />}
            <h3>
              <Link href={"/stores/" + s.id}>{s.name} →</Link>
            </h3>
            <p>{s.address || "Address to be confirmed"}</p>
            {s.eircode && <p>{s.eircode}</p>}
            <p>
              {preview
                ? "Opening hours to be confirmed"
                : h?.openTime && h.closeTime && !h.isClosed
                ? (time >= h.openTime && time < h.closeTime
                    ? "Open now"
                    : "Closed now") +
                  " · " +
                  h.openTime +
                  "–" +
                  h.closeTime
                : h
                  ? "Closed today"
                  : "Hours to be confirmed"}
            </p>
            {s.phone && <a href={"tel:" + s.phone}>{s.phone}</a>}
            {s.address && !s.address.startsWith("Preview") && (
              <a
                href={
                s.mapUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.address)
                }
              >
                Directions
              </a>
            )}
            {s.whatsapp && <a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a>}
            {s.contactEmail && <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>}
              </>
            )}
          </article>
        );
      })}
    </div>
  );
}
