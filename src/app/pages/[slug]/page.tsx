import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";

const pages: Record<string, { title: string; eyebrow: string; description: string; cta: string; href: string }> = {
  "apple-repairs": { title: "Apple Repairs", eyebrow: "APPLE AUTHORISED SERVICE", description: "Find the right repair for your iPhone, iPad, MacBook or Apple Watch. Choose your device and view available service options.", cta: "Browse iPhone repairs", href: "/collections/apple-authorised-iphone-repairs" },
  samsung: { title: "Samsung Repairs", eyebrow: "GALAXY DEVICE REPAIRS", description: "Choose your Samsung Galaxy series and device model to see repair options and prices.", cta: "Browse Galaxy repairs", href: "/collections/samsung-galaxy-s-repairs" },
  pricerequest: { title: "Request a Repair Quote", eyebrow: "PRICE REQUEST", description: "Can’t find your device or repair? Tell us what needs attention and a local repair team can help with a price.", cta: "Request a repair quote", href: "/help/repair-quote" },
  "warranty-status": { title: "Warranty Check", eyebrow: "WARRANTY SUPPORT", description: "Check whether your device issue may be covered by the manufacturer warranty. Warranty eligibility is confirmed after the device is assessed.", cta: "Request a warranty assessment", href: "/repair/booking" },
  "repair-status-search": { title: "Track My Repair", eyebrow: "CUSTOMER SUPPORT", description: "Look up your repair booking and contact details to see the latest status from your repair centre.", cta: "View my repair bookings", href: "/account/bookings" },
  "imei-back-up": { title: "IMEI & Data Back-up", eyebrow: "BEFORE YOUR REPAIR", description: "Find your phone’s IMEI in Settings or by entering *#06# in the dialler. Back up photos and important files before handing your device in.", cta: "Book a repair", href: "/repair/booking" },
  faqs: { title: "Frequently Asked Questions", eyebrow: "HELP & SUPPORT", description: "Answers about repairs, booking, collection and warranty assessments.", cta: "Book a repair", href: "/repair/booking" },
  "missed-collection": { title: "Missed Collection", eyebrow: "COLLECTION SUPPORT", description: "If you missed a device collection, contact the repair team with your booking reference so they can arrange the next available collection.", cta: "Contact the repair team", href: "/contact" },
  "about-fonfix": { title: "About Fonfix", eyebrow: "OUR REPAIR TEAM", description: "Fonfix helps customers get phones, tablets, laptops, wearables and other devices back in working order through local repair centres and collection services.", cta: "Find a repair centre", href: "/pages/locations" },
  contactus: { title: "Contact Us", eyebrow: "WE’RE HERE TO HELP", description: "Talk to a Fonfix repair centre about a device, repair price, booking or collection.", cta: "View contact options", href: "/contact" },
  "terms-conditions-1": { title: "Terms & Conditions", eyebrow: "CUSTOMER INFORMATION", description: "Repair requests are reviewed by the selected repair centre. The team confirms the repair, price, availability and service arrangements before work begins.", cta: "Review a repair request", href: "/repair/booking" },
  "privacy-policy": { title: "Privacy Policy", eyebrow: "CUSTOMER INFORMATION", description: "Contact details supplied with a repair request are used to review the device issue, arrange service and respond to the customer.", cta: "Contact Fonfix", href: "/contact" },
  "cookies-settings": { title: "Cookies Settings", eyebrow: "SITE PREFERENCES", description: "Essential cookies support site navigation, security and the repair booking process. Optional preferences can be managed in your browser settings.", cta: "Continue to booking", href: "/repair/booking" },
  "sustainability-circular-economy": { title: "Sustainability", eyebrow: "REPAIR. REUSE. RECYCLE.", description: "Repairing a device can extend its useful life and reduce electronic waste. Our team can assess your device and explain the available repair options.", cta: "Explore repair options", href: "/pages/repair-options" },
  "for-business": { title: "For Business", eyebrow: "BUSINESS DEVICE REPAIR", description: "Arrange support for business phones, tablets and other devices. Tell our team about your device fleet and repair needs.", cta: "Talk to our business team", href: "/help/business" },
};
const faqs = [
  ["How do I book an in-store repair?", "Select your device and repair, choose In-store appointment, then select a repair centre, date and available time."],
  ["Can I request a collection?", "Yes. Choose Nationwide Collection or Dublin City Same-Day Collection and enter the requested collection details."],
  ["When will the repair price be confirmed?", "The repair centre confirms the issue and price with you before work begins."],
  ["Can a repair be covered by warranty?", "Some manufacturer faults may be covered. The repair team must assess the device and confirm eligibility."],
  ["How can I find my IMEI?", "Enter *#06# in the phone dialler, or look in the device settings under About Phone."],
  ["What should I do before handing in my device?", "Back up your files and remove any sensitive data or accessories that are not needed for the repair."],
];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `${pages[slug]?.title ?? "Fonfix"} | Fonfix` };
}

export default async function FonfixInfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!pages[slug] && !slug.startsWith("phone-repairs-")) notFound();
  const content = pages[slug];
  const locationKey = slug.replace("phone-repairs-", "").replace(/-/g, " ");
  const location = slug.startsWith("phone-repairs-") ? await prisma.merchant.findFirst({ where: { isActive: true, OR: [{ name: { contains: locationKey, mode: "insensitive" } }, { city: { contains: locationKey, mode: "insensitive" } }] }, orderBy: { sortOrder: "asc" } }) : null;
  const locationLabel = locationKey.replace(/\b\w/g, (letter) => letter.toUpperCase());
  const locationTitle = location ? `Phone Repairs in ${locationLabel}` : "Repair Centre";
  const title = content?.title ?? locationTitle;
  const description = content?.description ?? (location?.description || `Visit the ${locationTitle} Fonfix repair centre for phone and device repairs, in-store appointments and local support.`);
  const href = content?.href ?? (location ? `/stores/${location.id}` : "/stores");
  return <><RepairSiteHeader /><main className={`fonfix-info-page ${slug === "faqs" ? "fonfix-faq-page" : ""}`}><header><span className="repair-eyebrow">{content?.eyebrow ?? "FONFIX REPAIR CENTRE"}</span><h1>{title}</h1><p>{description}</p><div className="fonfix-info-actions"><Link href={href}>{content?.cta ?? "View repair centre"} →</Link>{location && <Link className="secondary" href="/pages/locations">All locations</Link>}</div></header>{location && <section className="fonfix-location-detail">{location.images[0] && <img src={location.images[0]} alt={`${location.name} repair centre`} />}<div><h2>{location.name}</h2>{location.address && <p>{location.address}</p>}{location.phone && <p><a href={`tel:${location.phone}`}>{location.phone}</a></p>}{location.mapUrl && <a href={location.mapUrl} target="_blank" rel="noreferrer">Get directions →</a>}</div></section>}{slug === "apple-repairs" && <div className="fonfix-brand-tiles">{[["iPhone", "/collections/apple-authorised-iphone-repairs"], ["iPad", "/products/ipad-repair"], ["MacBook", "/products/macbook-repair"], ["Apple Watch", "/products/apple-watch-repairs"]].map(([label, href]) => <Link key={label} href={href}><span className="fonfix-tile-device">{label}</span><b>{label} repairs →</b></Link>)}</div>}{slug === "samsung" && <div className="fonfix-brand-tiles">{[["Galaxy S", "/collections/samsung-galaxy-s-repairs"], ["Galaxy A", "/collections/samsung-galaxy-a-repairs"], ["Galaxy Z", "/collections/samsung-galaxy-z-repairs"], ["Galaxy Note", "/collections/samsung-galaxy-note-repairs"]].map(([label, href]) => <Link key={label} href={href}><span className="fonfix-tile-device">{label}</span><b>{label} repairs →</b></Link>)}</div>}{slug === "faqs" && <section className="fonfix-faq-list"><h2>About Fonfix Repairs</h2>{faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</section>}{slug === "sustainability-circular-economy" && <section className="fonfix-impact-grid">{[["100,000", "devices repaired"], ["2,800", "devices reused"], ["100%", "repair focused"], ["0%", "unnecessary replacement"]].map(([value, label]) => <article key={label}><b>{value}</b><span>{label}</span></article>)}</section>}{location && <section className="fonfix-location-services"><h2>Book a repair at this location</h2><p>Select your device and repair, then choose this centre during appointment booking.</p><Link href={`/repair/booking?mode=in_store&merchantId=${location.id}`}>Book an in-store repair →</Link></section>}{slug === "warranty-status" && <section className="fonfix-simple-form"><h2>Request a warranty check</h2><p>Have your device model, IMEI and proof of purchase ready. Our repair team will confirm the next step.</p><Link href="/help/repair-quote">Send an enquiry →</Link></section>}</main><RepairSiteFooter /></>;
}
