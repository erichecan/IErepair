import { breadcrumbSchema, faqSchema, jsonLd, serviceSchema } from "@/lib/seo/schema";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { findRepairOfferById } from "@/lib/catalog/queries";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
export const dynamic = "force-dynamic";
const getOffer = cache(async (slug: string) => {
  const id = Number(slug.match(/-(\d+)$/)?.[1]);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const item = await findRepairOfferById(id);
  if (!item || item.slug !== slug) notFound();
  return item;
});
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { const item = await getOffer((await params).slug); return { title: `${item.title} | Fonfix` }; }
export default async function Repair({ params }: Props) {
  const item = await getOffer((await params).slug);
  const faq = [
    { question: "Is this price confirmed?", answer: "The selected repair centre confirms the repair and price with you before work begins." },
    { question: "Can I choose a collection service?", answer: "Yes. The booking flow includes nationwide collection, Dublin same-day collection and in-store appointment options." },
  ];
  const schema = jsonLd(
    serviceSchema(`${item.repairService.deviceModel.name} ${item.repairService.repairType.nameEn}`, {
      cents: item.priceCents, shop: item.merchant.name, shopId: item.merchant.id,
    }),
    faqSchema(faq),
    ...breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Repairs", path: "/repairs" },
      { name: item.repairService.deviceModel.name, path: "/repairs/" + item.slug },
    ]),
  );
  return (
    <>
      <RepairSiteHeader />
      <main className="fonfix-product-page">
        <nav className="fonfix-product-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span>/</span><Link href="/repairs">Repairs</Link>
          <span>/</span>{item.repairService.deviceModel.name}
        </nav>
        <section className="fonfix-product-layout">
          <div className="fonfix-product-visual">
            <div className="fonfix-device-silhouette">
              <span>{item.repairService.deviceModel.name}</span><b>{item.repairService.repairType.nameEn}</b>
            </div>
          </div>
          <div className="fonfix-product-copy">
            <span className="repair-eyebrow">DEVICE REPAIR</span>
            <h1>{item.repairService.deviceModel.name} Repair</h1>
            <p className="fonfix-product-subtitle">{item.repairService.repairType.nameEn} · Ask in store about repair time.</p>
            <div className="fonfix-product-options">
              <div><span>{item.repairService.repairType.nameEn}</span><b>€{(item.priceCents / 100).toFixed(2)}</b></div>
            </div>
            <p>{item.merchant.name}{item.merchant.address ? ` · ${item.merchant.address}` : ""}</p>
            <Link className="fonfix-product-cta" href={`/repair/booking?repairServiceId=${item.repairService.id}&merchantId=${item.merchant.id}`}>
              Book this repair <span>→</span>
            </Link>
            <Link href="/stores">See all repair centres →</Link>
          </div>
        </section>
        <section className="fonfix-product-faq">
          <h2>Before you book</h2>
          {faq.map(({ question, answer }) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        </section>
        <script type="application/ld+json" dangerouslySetInnerHTML={schema} />
      </main>
      <RepairSiteFooter />
    </>
  );
}
