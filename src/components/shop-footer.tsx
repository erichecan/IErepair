import Link from "next/link";
import { getSiteContentMap } from "@/lib/site-content";

export default async function ShopFooter() {
  const content = await getSiteContentMap(["site.name", "site.tagline", "footer.text", "footer.phone", "footer.email"]);
  const value = (key: string, fallback: string) => { const item = content.get(key)?.value; return typeof item === "string" ? item : fallback; };
  const siteName = value("site.name", "TICTECH");
  const tagline = value("site.tagline", "Your local tech & vapes specialist");
  const footerText = value("footer.text", "");
  const phone = value("footer.phone", "");
  const email = value("footer.email", "");
  const columns: { title: string; links: [string, string][] }[] = [
    { title: "Shop", links: [["Phones", "/phones"], ["Accessories", "/accessories"], ["Audio & gifts", "/collections/electronic-gifts"], ["Offers", "/deals"]] },
    { title: "Our shops", links: [["Find a shop", "/stores"], ["Repairs", "/repairs"], ["Trade in", "/trade-in"], ["Contact", "/contact"]] },
    { title: "Help", links: [["Track order", "/order?track=1"], ["Delivery & collection", "/info/delivery"], ["Returns", "/info/returns"], ["Warranty", "/info/warranty"]] },
    { title: "Explore", links: [["Buying guides", "/blog"], ["Student offers", "/students"], ["Business", "/help/business"], ["Aftercare", "/help/aftercare"]] },
  ];
  return (
    <footer className="retail-footer">
      <div className="retail-footer-shops">
        <div><small>LOCAL IRISH SHOPS</small><h2>{footerText || "Help from a real local team."}</h2>{phone && <a href={`tel:${phone}`}>{phone}</a>}{email && <a href={`mailto:${email}`}>{email}</a>}<Link href="/stores">Find your nearest shop →</Link></div>
        <div className="retail-footer-benefits"><span>Free local collection</span><span>Secure checkout</span><span>Repair support</span></div>
      </div>
      <div className="retail-footer-columns">
        {columns.map(({ title, links }) => (
          <div key={title}>
            <b>{title}</b>
            {links.map(([label, path]) => <Link key={path} href={path}>{label}</Link>)}
          </div>
        ))}
      </div>
      <div className="retail-footer-bottom"><span>© {siteName} · {tagline}</span><span className="payment-methods">Visa&nbsp; · &nbsp;Mastercard&nbsp; · &nbsp;Apple Pay</span></div>
    </footer>
  );
}
