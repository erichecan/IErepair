import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";

type Props = { params: Promise<{ slug: string }> };
const clean = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const words = slug.replace(/-repair$/, "").replace(/-/g, " ");
  return { title: `${words.replace(/\b\w/g, (letter) => letter.toUpperCase())} repair | Fonfix`, description: "Choose a repair for your device and book an appointment with a Fonfix repair centre." };
}

export default async function RepairProductPage({ params }: Props) {
  const { slug } = await params;
  const candidates = await prisma.deviceModel.findMany({
    where: { isActive: true, repairServices: { some: { isActive: true, merchantServices: { some: { isActive: true, merchant: { isActive: true } } } } } },
    include: { brand: true, repairServices: { where: { isActive: true, merchantServices: { some: { isActive: true, merchant: { isActive: true } } } }, include: { repairType: true, merchantServices: { where: { isActive: true, merchant: { isActive: true } }, select: { price: true } } } } },
  });
  const normalized = clean(slug.replace(/-repair$/, ""));
  const model = candidates.find((item) => clean(`${item.brand.name}-${item.name}`) === normalized || clean(item.name) === normalized || clean(`${item.brand.name}-${item.name}`).endsWith(normalized))
    ?? candidates.find((item) => normalized.includes(clean(item.name)) && normalized.includes(clean(item.brand.name)));
  if (!model) {
    const warranty = slug === "doro-warranty-service" || slug === "oem-warranty-service-samsung-huawei";
    const fallbackProducts: Record<string, { title: string; amount: string; detail: string; device: string }> = {
      "ipad-repair": { title: "iPad Repair", amount: "Request an estimate", detail: "Select your iPad model and repair issue. The service team confirms an estimate after assessment.", device: "Tablets & Laptops" },
      "apple-watch-repairs": { title: "Apple Watch Repair", amount: "Request an estimate", detail: "Choose your Apple Watch model and tell us about the issue to request a repair estimate.", device: "Wearables" },
      "macbook-repair": { title: "MacBook Repair", amount: "€49 diagnostic fee", detail: "A €49 diagnostic assessment helps identify the fault and confirm the repair options.", device: "Tablets & Laptops" },
      "xiaomi-e-scooter-repair": { title: "Xiaomi E-Scooter Repair", amount: "Request an estimate", detail: "Select your e-scooter model and describe the fault to request a repair estimate.", device: "E-Scooters" },
      "iphone-16-pro-repair": { title: "iPhone 16 Pro Repair", amount: "Screen replacement €404.66", detail: "Choose a repair issue to review available service options for your iPhone 16 Pro.", device: "Smartphones" },
      "samsung-galaxy-s23-ultra-repair": { title: "Samsung Galaxy S23 Ultra Repair", amount: "Choose a repair", detail: "Select the issue with your Galaxy S23 Ultra to see available repair prices.", device: "Smartphones" },
      "google-pixel-7-pro-repair": { title: "Google Pixel 7 Pro Repair", amount: "Choose a repair", detail: "Select the issue with your Pixel 7 Pro to see available repair prices.", device: "Smartphones" },
    };
    const fallback = fallbackProducts[slug];
    if (!warranty && !fallback) notFound();
    const title = warranty ? (slug.startsWith("doro") ? "Doro Warranty Service" : "OEM Warranty Service") : fallback!.title;
    const detail = warranty ? "Manufacturer warranty repairs are assessed by an authorised service team. Choose your device and send a request for an estimate." : fallback!.detail;
    const action = warranty ? "Request a warranty assessment" : "Choose your device";
    const device = warranty ? "Smartphones" : fallback!.device;
    return <><RepairSiteHeader /><main className="fonfix-product-page"><nav className="fonfix-product-breadcrumb"><Link href="/repair/booking">Book a repair</Link><span>/</span>{title}</nav><section className="fonfix-product-layout"><div className="fonfix-product-visual"><div className="fonfix-device-silhouette"><span>FONFIX</span><b>{title}</b></div></div><div className="fonfix-product-copy"><span className="repair-eyebrow">{warranty ? "DEVICE WARRANTY" : "DEVICE REPAIR"}</span><h1>{title}</h1><p className="fonfix-product-subtitle">{detail}</p><div className="fonfix-product-options"><div><span>{warranty ? "Warranty assessment" : "Repair options"}</span><b>{warranty ? "No charge" : fallback!.amount}</b></div></div><Link className="fonfix-product-cta" href={`/repair/booking?device=${device.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-")}`}>{action} →</Link><ul className="fonfix-product-benefits"><li>Local repair centres across Ireland</li><li>Choose in-store or collection service</li><li>Price confirmed before work begins</li></ul></div></section></main><RepairSiteFooter /></>;
  }
  const services = [...model.repairServices].sort((a, b) => a.repairType.sortOrder - b.repairType.sortOrder);
  return <><RepairSiteHeader /><main className="fonfix-product-page"><nav className="fonfix-product-breadcrumb"><Link href="/repair/booking">Book a repair</Link><span>/</span><Link href={`/pages/${model.brand.name.toLowerCase() === "apple" ? "apple-repairs" : model.brand.name.toLowerCase() === "samsung" ? "samsung" : "booking-a-repair"}`}>{model.brand.name}</Link><span>/</span>{model.name}</nav><section className="fonfix-product-layout"><div className="fonfix-product-visual"><div className="fonfix-device-silhouette"><span>{model.brand.name}</span><b>{model.name}</b></div></div><div className="fonfix-product-copy"><span className="repair-eyebrow">DEVICE REPAIR</span><h1>{model.name} Repair</h1><p className="fonfix-product-subtitle">Select the issue with your {model.name} to see the repair price and booking options.</p>{services.length ? <><label className="fonfix-product-label" htmlFor="repair-options">Choose your repair</label><div className="fonfix-product-options" id="repair-options">{services.map((service) => { const prices = service.merchantServices.map((offer) => Number(offer.price)); const price = Math.min(...prices); return <Link href={`/cart?repairServiceId=${service.id}`} key={service.id}><span>{service.repairType.nameEn} · Add to cart</span><b>{price ? `€${price.toFixed(2)}` : "Request an estimate"}</b></Link>; })}</div><Link className="fonfix-product-cta" href={`/repair/booking?modelId=${model.id}`}>Choose a repair <span>→</span></Link></> : <p>Repair options for this model are being confirmed.</p>}<ul className="fonfix-product-benefits"><li>Local repair centres across Ireland</li><li>Choose in-store or collection service</li><li>Price confirmed before work begins</li></ul></div></section><section className="fonfix-product-faq"><h2>Frequently asked questions</h2><details><summary>How long does a repair take?</summary><p>Repair times depend on the issue and parts availability. Your selected repair centre will confirm the expected timing.</p></details><details><summary>Can I book an in-store appointment?</summary><p>Yes. Select your repair, choose in-store appointment and pick an available date and time.</p></details></section></main><RepairSiteFooter /></>;
}
