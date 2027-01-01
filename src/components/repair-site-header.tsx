import Link from "next/link";

export default function RepairSiteHeader() {
  return <header className="fonfix-header">
    <Link className="fonfix-wordmark" href="/repair/booking" aria-label="Fonfix home"><span>FON</span><b>FIX</b></Link>
    <nav aria-label="Main navigation">
      <Link href="/repair/booking">Repair <span>⌄</span></Link>
      <Link href="/stores">Locations</Link>
      <Link href="/pages/repair-options">Repair Options</Link>
      <Link href="/pages/warranty-status">Warranty Check</Link>
      <Link href="/trade-in">Sell your phone</Link>
    </nav>
    <div className="fonfix-header-actions"><Link href="/search" aria-label="Search">⌕</Link><Link href="/cart" aria-label="Shopping cart">♧</Link></div>
  </header>;
}
