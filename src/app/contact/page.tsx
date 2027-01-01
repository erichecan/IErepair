import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Locations from "@/components/shop-locations";
import { settings } from "@/lib/retail-settings";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Contact() {
  const s = await settings();
  return (
    <>
      <ShopNav />
      <main className="local-shop">
        <h1>Contact your shop</h1>
        <Locations />
        <Link href="/help/aftercare">Send an enquiry →</Link>
        <p>
          {s.company} {s.cro && " · CRO " + s.cro}
        </p>
        {s.support && <a href={"mailto:" + s.support}>{s.support}</a>}
      </main>
      <ShopFooter />
    </>
  );
}
