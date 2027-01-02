import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import { findRepairModelById } from "@/lib/catalog/queries";
import { repairPath } from "@/lib/seo/registry";
import { breadcrumbSchema, jsonLd } from "@/lib/seo/schema";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ brand: string; model: string }> };

const getModel = cache(async (brandSlug: string, modelSlug: string) => {
  const modelId = Number(modelSlug.match(/-(\d+)$/)?.[1]);
  if (!Number.isSafeInteger(modelId) || modelId < 1) notFound();
  const model = await findRepairModelById(modelId);
  if (!model || model.brand.slug !== brandSlug) notFound();
  return model;
});

export async function generateMetadata({ params }: Props) {
  const { brand, model: modelSlug } = await params;
  const model = await getModel(brand, modelSlug);
  return {
    title: `${model.name} repairs and prices in Dublin | IERepair`,
    description: `Compare available ${model.name} repair services and listed prices at IERepair's Dublin shops.`,
    alternates: { canonical: `/repairs/models/${brand}/${modelSlug}` },
  };
}

export default async function RepairModelPage({ params }: Props) {
  const { brand, model: modelSlug } = await params;
  const model = await getModel(brand, modelSlug);
  const crumbs = breadcrumbSchema([
    { name: "Home", path: "/" }, { name: "Repairs", path: "/repairs" },
    { name: model.name, path: `/repairs/models/${brand}/${modelSlug}` },
  ]);
  return <>
    <RepairSiteHeader />
    <main className="fonfix-product-page">
      <nav className="fonfix-product-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href="/repairs">Repairs</Link><span>/</span>{model.name}
      </nav>
      <header className="fonfix-product-copy">
        <span className="repair-eyebrow">{model.brand.category.nameEn} REPAIRS · DUBLIN</span>
        <h1>{model.name} repair prices in Dublin</h1>
        <p>Choose a repair to see the current prices listed by each IERepair shop. The selected shop confirms the final quote before work begins.</p>
      </header>
      <section className="fonfix-product-faq">
        <h2>Available repairs</h2>
        {model.repairServices.map((service) => {
          const prices = service.merchantServices.map((offer) => Number(offer.price));
          const low = Math.min(...prices);
          const high = Math.max(...prices);
          const href = repairPath(model.brand.slug, model.name, service.repairType.nameEn, model.id, service.id);
          return <article key={service.id} className="fonfix-product-options">
            <h3><Link href={href}>{model.name} {service.repairType.nameEn}</Link></h3>
            <p>{low === high ? `From €${low.toFixed(2)}` : `€${low.toFixed(2)}–€${high.toFixed(2)} across listed shops`}</p>
            <ul>{service.merchantServices.map((offer) => <li key={offer.id}>
              <Link href={repairPath(model.brand.slug, model.name, service.repairType.nameEn, model.id, service.id)}>
                {offer.merchant.name}: €{Number(offer.price).toFixed(2)}
              </Link>
            </li>)}</ul>
          </article>;
        })}
      </section>
      {crumbs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(...crumbs)} />}
    </main>
    <RepairSiteFooter />
  </>;
}
