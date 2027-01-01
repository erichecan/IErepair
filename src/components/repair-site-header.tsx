import Link from "next/link";

export default function RepairSiteHeader() {
  return <header className="fonfix-header">
    <Link className="fonfix-wordmark" href="/repair/book" aria-label="Fonfix home"><span>FON</span><b>FIX</b></Link>
    <nav aria-label="Main navigation">
      <Link href="/repairs">Repair <span>⌄</span></Link>
      <Link href="/stores">Locations <span>⌄</span></Link>
      <Link href="/pages/repair-status-search">Track My Repair</Link>
      <Link href="/pages/warranty-status">Warranty Check</Link>
      <Link href="/trade-in">Sell your phone</Link>
    </nav>
    <div className="fonfix-header-actions">
      <Link href="/search" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg></Link>
      <Link href="/cart" aria-label="Shopping cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.1 11.1a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 9H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg></Link>
    </div>
  </header>;
}
