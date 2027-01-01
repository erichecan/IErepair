import Link from "next/link";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import { publishedRepairs } from "@/lib/published-repairs";
export const dynamic = "force-dynamic";
export default async function ProductSearch({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { q = "", sort = "" } = await searchParams;
  const query = q.trim().toLowerCase();
  const all = await publishedRepairs();
  const matched = all.filter((item) => [item.title, item.repairService.deviceModel.name, item.repairService.repairType.nameEn, item.merchant.name].some((value) => value.toLowerCase().includes(query)));
  const shown = [...matched];
  if (sort === "price") shown.sort((a, b) => Number(a.price) - Number(b.price));
  return <><RepairSiteHeader /><main className="fonfix-search-page"><p className="fonfix-product-breadcrumb"><Link href="/">Home</Link><span>/</span>Search</p><h1>{query ? `Search results for “${q}”` : "Search repair services"}</h1><p className="fonfix-search-intro">Search available device repairs and repair centres.</p><form action="/search" className="fonfix-search-form"><input name="q" defaultValue={q} aria-label="Search repairs" placeholder="Search by device, brand or repair" /><button>Search</button></form><div className="fonfix-collection-toolbar"><span>{matched.length} {matched.length === 1 ? "result" : "results"}</span><form action="/search"><input type="hidden" name="q" value={q} /><label>Sort by <select name="sort" defaultValue={sort}><option value="">Featured</option><option value="price">Price: low to high</option></select></label><button>Apply</button></form></div>{shown.length ? <div className="fonfix-model-grid">{shown.map((item) => <article key={item.id}><div className="fonfix-model-image"><span>{item.repairService.deviceModel.name}</span><b>{item.repairService.repairType.nameEn}</b></div><h2>{item.repairService.deviceModel.name} {item.repairService.repairType.nameEn}</h2><p>{item.merchant.name}</p><strong>€{item.price.toFixed(2)}</strong><Link href={`/repair/booking?repairServiceId=${item.repairService.id}`}>Choose this repair →</Link></article>)}</div> : <section className="fonfix-search-empty"><h2>No matching repairs found</h2><p>Try another device or ask a repair centre for a price.</p><Link href="/help/repair-quote">Request a repair quote →</Link></section>}</main><RepairSiteFooter /></>;
}
