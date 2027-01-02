import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import { findRepairServiceById, listSameFaultRepairs } from "@/lib/catalog/queries";
import { prisma } from "@/lib/prisma";
import { repairPath } from "@/lib/seo/registry";
import { breadcrumbSchema, faqSchema, jsonLd, serviceSchema } from "@/lib/seo/schema";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ brand: string; model: string; fault: string }> };

const getService = cache(async (brandSlug: string, modelSlug: string, faultSlug: string) => {
  const modelId = Number(modelSlug.match(/-(\d+)$/)?.[1]);
  const serviceId = Number(faultSlug.match(/-(\d+)$/)?.[1]);
  if (!Number.isSafeInteger(modelId) || modelId < 1 || !Number.isSafeInteger(serviceId) || serviceId < 1) notFound();
  const service = await findRepairServiceById(serviceId);
  if (!service || service.deviceModel.id !== modelId || service.deviceModel.brand.slug !== brandSlug) notFound();
  if (process.env.SEO_INDEXING_ENABLED === "true") {
    const page = await prisma.seoPage.findUnique({ where: { kind_sourceId: { kind: "repair", sourceId: String(serviceId) } }, select: { state: true } });
    if (page?.state !== "live") notFound();
  }
  return service;
});

export async function generateMetadata({ params }: Props) {
  const { brand, model, fault } = await params;
  const service = await getService(brand, model, fault);
  return {
    title: `${service.deviceModel.name} ${service.repairType.nameEn} price | IERepair Dublin`,
    description: `Compare the listed ${service.deviceModel.name} ${service.repairType.nameEn} prices at IERepair shops in Dublin. Book a shop and confirm the final quote before work begins.`,
    alternates: { canonical: `/repairs/models/${brand}/${model}/${fault}` },
    robots: process.env.SEO_INDEXING_ENABLED === "true" ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function RepairServicePage({ params }: Props) {
  const { brand, model, fault } = await params;
  const service = await getService(brand, model, fault);
  const liveRevision = process.env.SEO_INDEXING_ENABLED === "true" ? await (async () => {
    const page = await prisma.seoPage.findUnique({ where: { kind_sourceId: { kind: "repair", sourceId: String(service.id) } }, select: { state: true, liveRevisionId: true } });
    if (page?.state !== "live" || !page.liveRevisionId) return null;
    return prisma.seoRevision.findUnique({ where: { id: page.liveRevisionId }, select: { blocksJson: true, faqJson: true, metricsJson: true } });
  })() : null;
  const related = await listSameFaultRepairs(service.id);
  const modelPath = `/repairs/models/${brand}/${model}`;
  const title = `${service.deviceModel.name} ${service.repairType.nameEn}`;
  const prices = service.merchantServices.map((offer) => Number(offer.price));
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const defaultAnswer = `${title} in Dublin is listed from €${low.toFixed(2)}${low === high ? "" : ` to €${high.toFixed(2)}`} at IERepair. The selected shop confirms the final quote before work begins. Ask in store about repair time and warranty.`;
  const answer = (liveRevision?.metricsJson as { answer?: string } | undefined)?.answer || defaultAnswer;
  const defaultFaq = [
    { question: `How much is ${title}?`, answer: `Listed shop prices range from €${low.toFixed(2)} to €${high.toFixed(2)}. The selected shop confirms your final quote before work starts.` },
    { question: "How long does the repair take?", answer: "Ask your selected shop to confirm the repair time." },
    { question: "What warranty is included?", answer: "Ask your selected shop to confirm the warranty terms for this repair." },
    { question: "Do I need an appointment?", answer: "You can start an in-store booking online and choose an available shop." },
    { question: "Will my data be affected?", answer: "Back up your device before repair and ask the shop about this repair's data handling." },
  ];
  const faqCandidate = liveRevision?.faqJson as Array<{ question?: unknown; answer?: unknown }> | undefined;
  const faq = faqCandidate?.length && faqCandidate.every((item) => typeof item.question === "string" && typeof item.answer === "string")
    ? faqCandidate.map((item) => ({ question: item.question as string, answer: item.answer as string }))
    : defaultFaq;
  const blocksCandidate = liveRevision?.blocksJson as Array<{ heading?: unknown; body?: unknown }> | undefined;
  const contentBlocks = blocksCandidate?.filter((item) => typeof item.heading === "string" && typeof item.body === "string") ?? [];
  const crumbs = breadcrumbSchema([
    { name: "Home", path: "/" }, { name: "Repairs", path: "/repairs" },
    { name: service.deviceModel.name, path: modelPath }, { name: service.repairType.nameEn, path: repairPath(brand, service.deviceModel.name, service.repairType.nameEn, service.deviceModel.id, service.id) },
  ]);
  const schema = jsonLd(
    serviceSchema(title, { cents: Math.round(low * 100), shop: "IERepair Dublin", shopId: service.merchantServices[0].merchantId }),
    faqSchema(faq), ...crumbs,
  );

  return <>
    <RepairSiteHeader />
    <main className="fonfix-product-page">
      <nav className="fonfix-product-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href="/repairs">Repairs</Link><span>/</span>
        <Link href={modelPath}>{service.deviceModel.name}</Link><span>/</span>{service.repairType.nameEn}
      </nav>
      <header className="fonfix-product-copy">
        <span className="repair-eyebrow">IERepair · Dublin</span>
        <h1>{service.deviceModel.name} {service.repairType.nameEn} price</h1>
        <p>{answer}</p>
      </header>
      <section className="fonfix-product-faq">
        <h2>Prices by shop</h2>
        {service.merchantServices.map((offer) => <article className="fonfix-product-options" key={offer.id}>
          <h3>{offer.merchant.name}</h3>
          <p>{offer.merchant.address}</p>
          <p><strong>€{Number(offer.price).toFixed(2)}</strong></p>
          <p>Repair time and warranty: ask this shop.</p>
          <small>Price record updated {offer.updatedAt.toLocaleDateString("en-IE", { timeZone: "Europe/Dublin" })}</small>
          <p><Link className="fonfix-product-cta" href={`/repair/booking?mode=in_store&repairServiceId=${service.id}&merchantId=${offer.merchantId}`}>Book at {offer.merchant.name} →</Link></p>
        </article>)}
      </section>
      {contentBlocks.length > 0 && <section className="fonfix-product-faq">
        {contentBlocks.map((block, index) => <article key={index}><h2>{block.heading as string}</h2><p>{block.body as string}</p></article>)}
      </section>}
      <section className="fonfix-product-faq">
        <h2>Before you book</h2>
        {faq.map(({ question, answer: response }) => <details key={question}><summary>{question}</summary><p>{response}</p></details>)}
        <p>Price information is shown per shop and should be confirmed with that shop before work begins.</p>
      </section>
      <p><Link href={modelPath}>See all {service.deviceModel.name} repairs</Link></p>
      {related.length > 0 && <section className="fonfix-product-faq">
        <h2>Other models with this repair</h2>
        <ul>{related.map((item) => <li key={item.id}>
          <Link href={repairPath(item.deviceModel.brand.slug, item.deviceModel.name, item.repairType.nameEn, item.deviceModel.id, item.id)}>
            {item.deviceModel.brand.name} {item.deviceModel.name} {item.repairType.nameEn}
          </Link>
        </li>)}</ul>
      </section>}
      <script type="application/ld+json" dangerouslySetInnerHTML={schema} />
    </main>
    <RepairSiteFooter />
  </>;
}
