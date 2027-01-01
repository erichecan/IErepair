import Link from "next/link";

export default function RepairSiteFooter() {
  const columns = [
    { title: "Services", links: [["Repair Options", "/pages/repair-options"], ["For Business", "/pages/for-business"], ["Locations", "/pages/locations"], ["Price Request", "/pages/pricerequest"], ["Warranty Check", "/pages/warranty-status"]] },
    { title: "Customer Support", links: [["Track My Repair", "/pages/repair-status-search"], ["Find my IMEI", "/pages/imei-back-up"], ["Frequently Asked Questions", "/pages/faqs"], ["Partner Login", "/merchant/login"], ["Missed Collection?", "/pages/missed-collection"]] },
    { title: "Information", links: [["About Us", "/pages/about-fonfix"], ["Contact Us", "/pages/contactus"], ["Terms & Conditions", "/pages/terms-conditions-1"], ["Privacy Policy", "/pages/privacy-policy"], ["Cookies Settings", "/pages/cookies-settings"], ["Sustainability", "/pages/sustainability-circular-economy"]] },
  ];
  return <><footer className="fonfix-footer"><div className="fonfix-footer-main"><Link className="fonfix-wordmark" href="/repair/booking"><span>FON</span><b>FIX</b></Link>{columns.map((column) => <section key={column.title}><h2>{column.title}</h2>{column.links.map(([label, href]) => <Link href={href} key={label}>{label}</Link>)}</section>)}</div><div className="fonfix-footer-bottom"><span>© {new Date().getFullYear()} Fonfix. All rights reserved.</span><span>Visa · Mastercard · Apple Pay</span></div></footer><Link className="fonfix-chat" href="/contact" aria-label="Chat with Fonfix">☏</Link></>;
}
