import type { Metadata } from "next";
import Link from "next/link";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import { listRepairCatalogServices } from "@/lib/catalog/queries";
import { repairPath } from "@/lib/seo/paths";
import { r03RepairSelectionIds } from "@/lib/seo/r03-selection";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Repair page preview | IERepair", robots: { index: false, follow: false } };

export default async function RepairPreviewPage() {
  const services = await listRepairCatalogServices();
  const candidates = services.filter((service) => service.merchantServices.length === 3);
  const selectedIds = new Set<number>(r03RepairSelectionIds);
  const selected = candidates.filter((service) => selectedIds.has(service.id));
  return <>
    <RepairSiteHeader />
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: "32px 20px 56px" }}>
      <p className="repair-eyebrow">PREVIEW · NOT SUBMITTED FOR INDEXING</p>
      <h1>Repair page preview ({selected.length})</h1>
      <p>Each preview uses the current active quote records. Open a page to check its model, repair, shop prices and booking links. Prices are live database values; confirm them with the shop before approving publication.</p>
      <p><strong>Release status: closed.</strong> These pages are visible for review but are not in the sitemap and this preview page is noindex.</p>
      <div style={{ display: "grid", gap: 12 }}>
        {selected.map((service) => {
          const path = repairPath(service.deviceModel.brand.slug, service.deviceModel.name, service.repairType.nameEn, service.deviceModel.id, service.id);
          return <article key={service.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap", padding: 18, border: "1px solid #dce5eb", borderRadius: 12, background: "white" }}>
            <div>
              <h2 style={{ margin: "0 0 6px", fontSize: 18 }}>{service.deviceModel.brand.name} {service.deviceModel.name} · {service.repairType.nameEn}</h2>
              <p style={{ margin: 0, color: "#596873" }}>{service.merchantServices.map((offer) => `${offer.merchant.name} €${Number(offer.price).toFixed(2)}`).join(" · ")}</p>
            </div>
            <Link href={path} style={{ fontWeight: 700 }}>Open preview →</Link>
          </article>;
        })}
      </div>
      <p style={{ marginTop: 24 }}><Link href="/repairs">Back to repairs</Link></p>
    </main>
    <RepairSiteFooter />
  </>;
}
