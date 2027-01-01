import Link from "next/link";
import { prisma } from "@/lib/prisma";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
export const dynamic = "force-dynamic";
export default async function Shops() {
  const allShops = await prisma.merchant.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, address: true, city: true, images: true, description: true } });
  const targets = ["grafton", "blanchardstown", "galway", "cork"];
  const known = targets.map((target) => allShops.find((shop) => `${shop.name} ${shop.city || ""}`.toLowerCase().includes(target))).filter((shop) => shop !== undefined);
  const shops = known.length ? known : allShops.slice(0, 4);
  return <><RepairSiteHeader /><main className="fonfix-locations-page"><header><span className="repair-eyebrow">FONFIX REPAIR CENTRES</span><h1>Our repair locations</h1><p>Find a repair centre and choose an in-store appointment that works for you.</p></header><div className="fonfix-location-grid">{shops.map((shop) => { const haystack = `${shop.name} ${shop.city || ""}`.toLowerCase(); const city = targets.find((target) => haystack.includes(target)) ? targets.find((target) => haystack.includes(target))! : (shop.city || shop.name); const locationSlug = city === "grafton" ? "grafton-street" : city; const slug = `phone-repairs-${locationSlug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`; return <article key={shop.id}>{shop.images[0] ? <img src={shop.images[0]} alt={`${shop.name} storefront`} /> : <div className="fonfix-location-placeholder">FONFIX · {city}</div>}<div><h2>{shop.name}</h2>{shop.address && <p>{shop.address}</p>}<p>{shop.description || `Device repairs and in-store appointments in ${city}.`}</p><div><Link href={`/pages/${slug}`}>View location →</Link><Link href={`/repair/booking?mode=in_store&merchantId=${shop.id}`}>Book a repair</Link></div></div></article>; })}</div></main><RepairSiteFooter /></>;
}
