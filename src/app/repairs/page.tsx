import Link from "next/link";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import { publishedRepairs } from "@/lib/published-repairs";
export const dynamic = "force-dynamic";
export async function generateMetadata() { return { title: "Phone and device repairs | Fonfix", description: "View repair services and book a local Fonfix repair." }; }
export default async function Repairs() {
  const offers = await publishedRepairs();
  const unique = [...new Map(offers.map((offer) => [offer.repairService.id, offer])).values()];
  return <><RepairSiteHeader /><main className="fonfix-collection-page"><header><span className="repair-eyebrow">FONFIX REPAIRS</span><h1>Phone and device repairs</h1><p>Choose your device and repair, then select collection or an in-store appointment.</p><Link className="fonfix-product-cta" href="/repair/booking">Book a repair →</Link></header><div className="fonfix-home-device-grid">{[["Smartphones", "smartphones"], ["Tablets & Laptops", "tablets-laptops"], ["Wearables", "wearables"], ["E-Scooters", "e-scooters"]].map(([label, key]) => <Link href={`/repair/booking?device=${key}`} key={key}><span>▯</span><b>{label}</b><i>Browse repairs →</i></Link>)}</div><div className="fonfix-collection-toolbar"><span>{unique.length} available repair services</span><Link href="/repair/search">Search by device or area →</Link></div><div className="fonfix-model-grid">{unique.map((offer) => <article key={offer.repairService.id}><div className="fonfix-model-image"><span>{offer.repairService.deviceModel.name}</span><b>{offer.repairService.repairType.nameEn}</b></div><h2>{offer.repairService.deviceModel.name} {offer.repairService.repairType.nameEn}</h2><p>{offer.merchant.name}</p><strong>€{offer.price.toFixed(2)}</strong><Link href={`/repairs/${offer.slug}`}>View repair →</Link></article>)}</div></main><RepairSiteFooter /></>;
}
