import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { discoveryPages } from "@/lib/discovery";
import { shopItems } from "@/lib/shop";
import ShopFAQ from "@/components/shop-faq";
import Locations from "@/components/shop-locations";
import Cards from "@/components/shop-cards";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
type Props = { params: Promise<{ category: string }>; searchParams: Promise<{ page?: string }> };
export const dynamic = "force-dynamic";
const repairCollections: Record<string, { title: string; brand: string; model: string }> = {
  "google-pixel-repairs": { title: "Google Pixel Repairs", brand: "google", model: "pixel" },
  "xiaomi-repairs": { title: "Xiaomi Repairs", brand: "xiaomi", model: "" },
  "honor-phone-repairs": { title: "Honor Phone Repairs", brand: "honor", model: "" },
  "apple-authorised-iphone-repairs": { title: "Apple Authorised iPhone Repairs", brand: "apple", model: "iphone" },
  "samsung-galaxy-s-repairs": { title: "Samsung Galaxy S Repairs", brand: "samsung", model: "galaxy s" },
  "samsung-galaxy-a-repairs": { title: "Samsung Galaxy A Repairs", brand: "samsung", model: "galaxy a" },
  "samsung-galaxy-z-repairs": { title: "Samsung Galaxy Z Repairs", brand: "samsung", model: "galaxy z" },
  "samsung-galaxy-note-repairs": { title: "Samsung Galaxy Note Repairs", brand: "samsung", model: "galaxy note" },
};
export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  if (repairCollections[category]) return { title: `${repairCollections[category].title} | Fonfix` };
  const c = await prisma.productCategory.findUnique({ where: { slug: category } });
  return { title: (c?.nameEn || "Collection") + " | Fonfix" };
}
async function RepairCollection({ slug, page }: { slug: string; page: number }) {
  const config = repairCollections[slug];
  const allModels = await prisma.deviceModel.findMany({
    where: { isActive: true, brand: { name: { contains: config.brand, mode: "insensitive" } }, repairServices: { some: { isActive: true, merchantServices: { some: { isActive: true, merchant: { isActive: true } } } } } },
    include: { brand: true, repairServices: { where: { isActive: true, merchantServices: { some: { isActive: true, merchant: { isActive: true } } } }, include: { merchantServices: { where: { isActive: true, merchant: { isActive: true } }, select: { price: true } } } } },
    orderBy: [{ year: "desc" }, { name: "asc" }],
  });
  const models = allModels.filter((model) => !config.model || model.name.toLowerCase().includes(config.model));
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(models.length / pageSize));
  const activePage = Math.min(Math.max(1, page), pageCount);
  const pageModels = models.slice((activePage - 1) * pageSize, activePage * pageSize);
  return <><RepairSiteHeader /><main className="fonfix-collection-page"><header><span className="repair-eyebrow">FONFIX DEVICE REPAIRS</span><h1>{config.title}</h1><p>Select your device model to view available repairs and booking options.</p></header><div className="fonfix-collection-toolbar"><span>{models.length} device models</span><label>Sort by <select defaultValue="featured"><option value="featured">Featured</option><option value="newest">Newest</option></select></label></div><div className="fonfix-model-grid">{pageModels.map((model) => { const productSlug = `${model.brand.slug}-${model.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-repair`; const prices = model.repairServices.flatMap((item) => item.merchantServices.map((offer) => Number(offer.price))); const lowest = prices.length ? Math.min(...prices) : 0; return <article key={model.id}><div className="fonfix-model-image"><span>{model.brand.name}</span><b>{model.name}</b></div><h2>{model.name}</h2><p>{lowest ? `Repairs from €${lowest.toFixed(2)}` : "View repair options"}</p><Link href={`/products/${productSlug}`}>Choose repair <span>→</span></Link></article>; })}</div>{pageCount > 1 && <nav className="fonfix-pagination" aria-label="Collection pages">{Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => <Link className={number === activePage ? "active" : ""} href={`/collections/${slug}${number > 1 ? `?page=${number}` : ""}`} key={number}>{number}</Link>)}</nav>}<section className="fonfix-collection-bottom"><h2>Book an in-store repair</h2><p>Choose a device and repair, then select a Fonfix repair centre and appointment.</p><Link href="/repair/booking">Book a repair →</Link></section></main><RepairSiteFooter /></>;
}
export default async function Collection({ params, searchParams }: Props) {
  const { category } = await params;
  if (repairCollections[category]) return RepairCollection({ slug: category, page: Number((await searchParams).page) || 1 });
  const allProducts = await shopItems();
  const products = allProducts.filter((product) => product.categorySlug === category);
  if (!products.length && (category === "tablets" || category === "laptops")) {
    const title = category === "tablets" ? "Tablets" : "Laptops";
    return <><ShopNav /><main className="local-shop catalogue"><Link href="/">Home</Link> / Shop<h1>{title}</h1><p>No {title.toLowerCase()} are currently listed.</p></main><ShopFooter /></>;
  }
  if (!products.length) notFound();
  const heading = products[0].category;
  return <><ShopNav /><main className="local-shop catalogue"><Link href="/">Home</Link> / Shop<h1>{heading}</h1><p>Compare shop prices and collection availability.</p><div className="catalogue-toolbar"><span>{products.length} real product listings</span><Link href="/accessories">Browse all accessories →</Link></div><Cards items={products} /><h2>Collect by shop</h2>{[...discoveryPages(products)].map(([slug, product]) => <p key={slug}><Link href={`/local/${slug}`}>{product.title} →</Link></p>)}<ShopFAQ category={products[0].category} /><Locations /></main><ShopFooter /></>;
}
