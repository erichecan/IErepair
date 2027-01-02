import Link from "next/link";
import { shopItems } from "@/lib/shop";
import { discoveryPages } from "@/lib/discovery";
import { publishedRepairs } from "@/lib/published-repairs";
import { prisma } from "@/lib/prisma";
import { settings } from "@/lib/retail-settings";
import { guides } from "@/lib/buying-guides";
import { isStoreListingReady } from "@/lib/store-listing";
import ReviewBatches from "./ReviewBatches";

export const dynamic = "force-dynamic";
export default async function SeoMatrixPage() {
  const [items, repairs, merchants, storefront, productCount] = await Promise.all([
    shopItems(),
    publishedRepairs(),
    prisma.merchant.findMany({ where: { isActive: true }, select: { id: true, name: true, address: true, phone: true, images: true, merchantHours: { select: { dayOfWeek: true } } } }),
    settings(),
    prisma.product.count({ where: { isActive: true, status: "active" } }),
  ]);
  const inStock = items.filter((item) => item.offers.some((offer) => offer.available > 0));
  const phoneItems = inStock.filter((item) => ["phones", "new-phones", "smartphones"].includes(item.categorySlug));
  const newPhones = phoneItems.filter((item) => item.variant?.condition?.toLowerCase() === "new").length;
  const refurbishedPhones = phoneItems.filter((item) => ["used", "refurbished", "pre-owned", "renewed"].includes(item.variant?.condition?.toLowerCase() ?? "")).length;
  const localPages = discoveryPages(inStock);
  const readyStores = merchants.filter(isStoreListingReady);
  const missingStoreFacts = merchants.filter((shop) => !shop.address || /preview|to be confirmed|tbc/i.test(shop.address) || !shop.phone || shop.images.length === 0 || shop.merchantHours.length < 7);
  const collections = [...new Set(inStock.map((item) => item.categorySlug))];
  const qualifiedRoutes = new Set([
    "/", "/blog", ...(phoneItems.length ? ["/phones"] : []), "/accessories", "/deals", "/repair/booking", "/trade-in", "/contact", "/shops", "/repairs", "/info/delivery", "/info/returns", "/info/warranty", "/help/trade-in", "/search",
    ...storefront.posts.map((post) => `/blog/${post.slug}`),
    ...guides.map((guide) => `/guides/${guide.slug}`),
    ...[...localPages.keys()].map((slug) => `/local/${slug}`),
    ...readyStores.map((shop) => `/stores/${shop.id}`),
    ...inStock.map((item) => `/accessories/${encodeURIComponent(item.sku)}`),
    ...collections.map((category) => `/collections/${encodeURIComponent(category)}`),
    ...repairs.map((repair) => `/repairs/${repair.slug}`),
  ]);
  const qualifiedCount = qualifiedRoutes.size;
  const pct = Math.min(100, Math.round((qualifiedCount / 3000) * 100));
  const domainsConfigured = Boolean(process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL);
  const rows = [
    ["真实商品页（有库存）", String(inStock.length), "来自当前商品与门店报价数据"],
    ["手机页（新机）", String(newPhones), "只统计真实 phone 类目和 condition=new 的商品"],
    ["手机页（翻新）", String(refurbishedPhones), "只统计真实翻新/二手机型"],
    ["合格本地商品页", String(localPages.size), "每页至少含 2 个真实且在库的商品"],
    ["公开维修报价页", String(repairs.length), "需要门店已发布具体维修报价"],
    ["门店信息待确认", String(missingStoreFacts.length), "地址、电话、照片、营业时间任一缺失"],
    ["站点域名", domainsConfigured ? "已配置" : "未配置", "用于 canonical、robots 与 sitemap"],
  ];
  return (
    <div style={{ maxWidth: 1050 }}>
      <header style={{ marginBottom: 26 }}><h1 style={{ fontSize: 26, marginBottom: 6 }}>SEO 长尾页矩阵</h1><p style={{ color: "#66717a", margin: 0 }}>只提交有真实商品、门店库存或维修报价支撑的 URL。目标 3,000 页，当前合格页面估算 {qualifiedCount} 页（{pct}%）。</p></header>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14, marginBottom: 24 }}>
        {rows.map(([label, value, note]) => <section key={label} style={{ padding: 18, border: "1px solid #dce5eb", borderRadius: 12, background: "white" }}><div style={{ color: "#66717a", fontSize: 13 }}>{label}</div><strong style={{ display: "block", fontSize: 27, margin: "6px 0" }}>{value}</strong><small style={{ color: "#66717a", lineHeight: 1.45 }}>{note}</small></section>)}
      </div>
      <section style={{ padding: 22, borderRadius: 12, background: "#fff", border: "1px solid #dce5eb" }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>当前可执行的内容来源</h2>
        <ul style={{ lineHeight: 1.8, color: "#3e4b57" }}>
          <li>{productCount} 个启用商品，{inStock.length} 个当前有门店库存。手机分类中有 {phoneItems.length} 个真实机型。</li>
          <li>{merchants.length} 家启用门店，{repairs.length} 条公开维修报价。维修机型 × 故障 × 地区页需要先补真实报价。</li>
          <li>本地商品页以品类/系列 × 门店生成，低于 2 个实际在库商品时自动不生成。</li>
          <li>博客和指南只从后台文章、已审核指南生成。没有内容的关键词不自动建页。</li>
        </ul>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}><Link href="/admin/products">补商品目录 →</Link><Link href="/admin/repair-catalog">补维修目录 →</Link><Link href="/admin/merchants">确认门店资料 →</Link><Link href="/admin/retail">维护指南与文章 →</Link></div>
      </section>
      <ReviewBatches />
    </div>
  );
}
