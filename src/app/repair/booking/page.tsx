import { Suspense } from "react";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import RepairBookingWizard from "../book/repair-booking-wizard";
import { getSiteContent } from "@/lib/site-content";
import { DEFAULT_REPAIR_FLOW_CONFIG, type RepairFlowConfig } from "@/lib/repair-flow-config";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: "Book a repair | Fonfix", description: "Choose your device, repair and booking option." };
}

export default async function RepairBookingPage() {
  const config = (await getSiteContent<RepairFlowConfig>("repair.flow.config")) ?? DEFAULT_REPAIR_FLOW_CONFIG;
  return <>
    <RepairSiteHeader />
    <main className="fonfix-repair-page">
      <section className="fonfix-booking-hero">
        <div className="fonfix-booking-hero-inner">
          <span className="repair-eyebrow">BOOK A REPAIR</span>
          <h1>Let’s get your device fixed<span>.</span></h1>
          <p>Select your device type and manufacturer to get started with your repair.</p>
        </div>
      </section>
      <Suspense fallback={<div className="repair-wizard-loading">Loading repair options…</div>}><RepairBookingWizard initialConfig={config} /></Suspense>
      <section className="fonfix-booking-lower">
        <div className="repair-help-grid"><article><span>⌕</span><h3>Need help choosing a repair?</h3><p>Our team can help identify your device and recommend the right repair.</p><a href="/contact">Contact our team →</a></article><article><span>⌖</span><h3>Visit a Fonfix repair centre</h3><p>Choose a convenient shop for an in-store repair appointment.</p><a href="/stores">View all locations →</a></article></div>
        <div className="fonfix-booking-faq"><span className="repair-eyebrow">REPAIR SUPPORT</span><h2>Frequently asked questions</h2>{config.faq.map((item, index) => <details key={`${item.question}-${index}`}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div>
      </section>
    </main>
    <RepairSiteFooter />
  </>;
}
