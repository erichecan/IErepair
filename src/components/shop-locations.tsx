import Link from "next/link";
import { prisma } from "@/lib/prisma";
export default async function Locations() {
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
    <div className="shop-grid">
      {stores.map((s) => {
        const h = s.merchantHours.find((h) => h.dayOfWeek === weekday);
        const preview = /preview|to be confirmed|tbc/i.test([s.name, s.address || ""].join(" "));
        return (
          <article key={s.id} className="location-card">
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
          </article>
        );
      })}
    </div>
  );
}
