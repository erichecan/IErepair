import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { publishedRepairs } from "@/lib/published-repairs";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
export const dynamic = "force-dynamic";
const getOffer = cache(async (slug: string) => (await publishedRepairs()).find((item) => item.slug === slug) ?? notFound());
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { const item = await getOffer((await params).slug); return { title: `${item.title} | Fonfix` }; }
export default async function Repair({ params }: Props) {
  const item = await getOffer((await params).slug);
  return <><RepairSiteHeader /><main className="fonfix-product-page"><nav className="fonfix-product-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/repairs">Repairs</Link><span>/</span>{item.repairService.deviceModel.name}</nav><section className="fonfix-product-layout"><div className="fonfix-product-visual"><div className="fonfix-device-silhouette"><span>{item.repairService.deviceModel.name}</span><b>{item.repairService.repairType.nameEn}</b></div></div><div className="fonfix-product-copy"><span className="repair-eyebrow">DEVICE REPAIR</span><h1>{item.repairService.deviceModel.name} Repair</h1><p className="fonfix-product-subtitle">{item.repairService.repairType.nameEn} · Estimated service time {item.repairService.durationMinutes} minutes.</p><div className="fonfix-product-options"><div><span>{item.repairService.repairType.nameEn}</span><b>€{item.price.toFixed(2)}</b></div></div><p>{item.merchant.name}{item.merchant.address ? ` · ${item.merchant.address}` : ""}</p><Link className="fonfix-product-cta" href={`/repair/booking?repairServiceId=${item.repairService.id}&merchantId=${item.merchant.id}`}>Book this repair <span>→</span></Link><Link href="/pages/locations">See all repair centres →</Link></div></section><section className="fonfix-product-faq"><h2>Before you book</h2><details><summary>Is this price confirmed?</summary><p>The selected repair centre confirms the repair and price with you before work begins.</p></details><details><summary>Can I choose a collection service?</summary><p>Yes. The booking flow includes nationwide collection, Dublin same-day collection and in-store appointment options.</p></details></section></main><RepairSiteFooter /></>;
}
