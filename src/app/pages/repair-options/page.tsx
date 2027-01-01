import Link from "next/link";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";

const options = [
  { icon: "↗", title: "Nationwide Collection or Drop Off Service", description: "Book a repair from anywhere in Ireland. Arrange collection or drop your device at a convenient repair centre.", detail: "Available nationwide", href: "/repair/booking?mode=nationwide_collection" },
  { icon: "◷", title: "Dublin City Same-Day Collection", description: "Request a same-day collection in Dublin and our team will confirm the available collection window.", detail: "Dublin City", href: "/repair/booking?mode=dublin_same_day" },
  { icon: "⌖", title: "In-store appointment booking", description: "Choose a repair centre, select an available appointment time and bring your device to our team.", detail: "Four repair locations", href: "/repair/booking?mode=in_store" },
];

export default function RepairOptionsPage() {
  return <><RepairSiteHeader /><main className="fonfix-info-page"><header><span className="repair-eyebrow">FONFIX REPAIR SERVICE</span><h1>Repair Options</h1><p>Choose the repair service that works for you. Start by selecting your device and repair.</p></header><section className="fonfix-option-grid">{options.map((option) => <article key={option.title}><span className="fonfix-option-icon">{option.icon}</span><h2>{option.title}</h2><p>{option.description}</p><small>{option.detail}</small><Link href={option.href}>Book this option <b>→</b></Link></article>)}</section><section className="fonfix-info-note"><h2>Ready to get started?</h2><p>Select your device, manufacturer and repair to see the available options.</p><Link href="/repair/booking">Book a repair →</Link></section></main><RepairSiteFooter /></>;
}
