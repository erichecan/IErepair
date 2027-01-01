import Link from "next/link";

export default function RepairSiteHeader() {
  return <header className="fonfix-header">
    <Link className="fonfix-wordmark" href="/repair/book" aria-label="Fonfix home"><img src="/fonfix/logo.png" alt="Fonfix" width="130" height="25" /></Link>
    <nav aria-label="Main navigation">
      <Link href="/repairs">Repair <span>⌄</span></Link>
      <Link href="/stores">Locations <span>⌄</span></Link>
      <Link href="/pages/repair-status-search">Track My Repair</Link>
      <Link href="/pages/warranty-status">Warranty Check</Link>
      <Link href="/trade-in">Sell your phone</Link>
    </nav>
    <div className="fonfix-header-actions"><Link href="/search" aria-label="Search">⌕</Link><Link href="/cart" aria-label="Shopping cart">♧</Link></div>
  </header>;
}
