import Link from "next/link";
import { settings } from "@/lib/retail-settings";
import { money } from "@/lib/shop";
export default async function Promises() {
  const s = await settings();
  return (
    <aside className="promise-strip">
      <Link href="/info/delivery">Collection &amp; delivery</Link>
      <Link href="/info/returns">
        {s.policiesApproved ? s.returnsDays + "-day returns" : "Return options"}
      </Link>
      <Link href="/info/warranty">
        {s.policiesApproved
          ? "Repair cover · " + s.repairMonths + " months"
          : "Warranty support"}
      </Link>
      {s.policiesApproved && (
        <span>Standard delivery free over {money(s.freeAt)}</span>
      )}
    </aside>
  );
}
