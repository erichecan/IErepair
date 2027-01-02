import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { mkdir, writeFile } from "node:fs/promises";
import { productPath, repairPath } from "../../src/lib/seo/paths";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not configured");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    await tx.$executeRawUnsafe("SET LOCAL statement_timeout = '8s'");
    const rows = await tx.$queryRawUnsafe<Array<{ report: unknown }>>(`
      SELECT jsonb_build_object(
        'counts', jsonb_build_object(
          'categories', (SELECT count(*) FROM "DeviceCategory"),
          'brands', (SELECT count(*) FROM "DeviceBrand"),
          'models', (SELECT count(*) FROM "DeviceModel"),
          'activeModels', (SELECT count(*) FROM "DeviceModel" WHERE "isActive"),
          'repairTypes', (SELECT count(*) FROM "RepairType"),
          'activeRepairServices', (SELECT count(*) FROM "RepairService" WHERE "isActive"),
          'activeOffers', (SELECT count(*) FROM "MerchantService" ms JOIN "RepairService" rs ON rs.id=ms."repairServiceId" JOIN "Merchant" m ON m.id=ms."merchantId" WHERE ms."isActive" AND rs."isActive" AND m."isActive" AND ms.price>0),
          'merchants', (SELECT count(*) FROM "Merchant" WHERE "isActive"),
          'activeProducts', (SELECT count(*) FROM "Product" p JOIN "ProductCategory" c ON c.id=p."categoryId" WHERE p."isActive" AND p.status='active' AND c.visible),
          'productsWithImages', (SELECT count(*) FROM "Product" p JOIN "ProductCategory" c ON c.id=p."categoryId" WHERE p."isActive" AND p.status='active' AND c.visible AND cardinality(p.images)>0),
          'productsWithDescription', (SELECT count(*) FROM "Product" p JOIN "ProductCategory" c ON c.id=p."categoryId" WHERE p."isActive" AND p.status='active' AND c.visible AND coalesce(length(trim(p.description)),0)>0),
          'productsWithSku', (SELECT count(*) FROM "Product" p JOIN "ProductCategory" c ON c.id=p."categoryId" WHERE p."isActive" AND p.status='active' AND c.visible AND p.sku IS NOT NULL),
          'productsWithAvailableOffer', (SELECT count(DISTINCT p.id) FROM "Product" p JOIN "ProductCategory" c ON c.id=p."categoryId" JOIN "MerchantProduct" mp ON mp."productId"=p.id JOIN "Merchant" m ON m.id=mp."merchantId" WHERE p."isActive" AND p.status='active' AND c.visible AND mp."isActive" AND mp.available>0 AND mp.price>0 AND m."isActive")
        ),
        'stores', (SELECT coalesce(jsonb_agg(jsonb_build_object('id',m.id,'name',m.name,'addressPresent',nullif(trim(m.address),'') IS NOT NULL,'phonePresent',nullif(trim(m.phone),'') IS NOT NULL,'hoursRows',h.n,'fullHours',h.n=7) ORDER BY m.id),'[]'::jsonb) FROM "Merchant" m CROSS JOIN LATERAL (SELECT count(*)::int n FROM "MerchantHours" WHERE "merchantId"=m.id) h WHERE m."isActive"),
        'repairCoverage', (SELECT coalesce(jsonb_agg(jsonb_build_object('serviceId',rs.id,'modelId',dm.id,'brand',db.name,'brandSlug',db.slug,'model',dm.name,'fault',rt."nameEn",'offerCount',coalesce(x.n,0),'prices',coalesce(x.prices,'[]'::jsonb),'durationMinutes',rs."durationMinutes") ORDER BY rs.id),'[]'::jsonb) FROM "RepairService" rs JOIN "DeviceModel" dm ON dm.id=rs."deviceModelId" JOIN "DeviceBrand" db ON db.id=dm."brandId" JOIN "RepairType" rt ON rt.id=rs."repairTypeId" LEFT JOIN LATERAL (SELECT count(*)::int n,jsonb_agg(jsonb_build_object('storeId',ms."merchantId",'storeName',m.name,'price',ms.price,'offerId',ms.id,'updatedAt',ms."updatedAt") ORDER BY ms."merchantId") prices FROM "MerchantService" ms JOIN "Merchant" m ON m.id=ms."merchantId" WHERE ms."repairServiceId"=rs.id AND ms."isActive" AND m."isActive" AND ms.price>0) x ON true WHERE rs."isActive"),
        'products', (SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'sku',p.sku,'category',c.slug,'name',coalesce(nullif(p."nameEn",''),p.name),'imageCount',cardinality(p.images),'descriptionPresent',coalesce(length(trim(p.description)),0)>0,'offerCount',coalesce(x.n,0),'availableOfferCount',coalesce(x.available,0),'updatedAt',p."updatedAt") ORDER BY p.id),'[]'::jsonb) FROM "Product" p JOIN "ProductCategory" c ON c.id=p."categoryId" LEFT JOIN LATERAL (SELECT count(*)::int n,count(*) FILTER(WHERE mp.available>0)::int available FROM "MerchantProduct" mp JOIN "Merchant" m ON m.id=mp."merchantId" WHERE mp."productId"=p.id AND mp."isActive" AND m."isActive" AND mp.price>0) x ON true WHERE p."isActive" AND p.status='active' AND c.visible)
      ) AS report
    `);
    const report = rows[0]?.report;
    if (!report) throw new Error("Inventory query returned no result");
    const outputDir = process.env.P00_OUTPUT_DIR || "artifacts/seo/p00-2027-01-01";
    await mkdir(outputDir, { recursive: true });
    await writeFile(`${outputDir}/database-inventory.json`, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
    const data = report as { repairCoverage: Array<Record<string, unknown>>; products: Array<Record<string, unknown>> };
    const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"','""')}"`;
    const repairCsv = ["kind,sourceId,oldPath,targetPath,reason,action,inlinks,lastModified"];
    const linkCsv = ["kind,sourceId,oldPath,targetPath,inlinks,source"];
    for (const row of data.repairCoverage) {
      const serviceId = Number(row.serviceId);
      const offers = row.prices as Array<{ offerId: number; storeName: string; updatedAt: string }>;
      const targetPath = repairPath(String(row.brandSlug), String(row.model), String(row.fault), Number(row.modelId), serviceId);
      for (const offer of offers) {
        const title = [row.model, row.fault, offer.storeName].join(" · ");
        const oldPath = "/repairs/" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "") + `-${offer.offerId}`;
        repairCsv.push(["repair", serviceId, oldPath, targetPath, `Legacy offer ${offer.offerId}; service ${serviceId}; model ${row.modelId}`, "candidate-only-no-redirect", "unknown", offer.updatedAt].map(csvCell).join(","));
        linkCsv.push(["repair", serviceId, oldPath, targetPath, "unknown", "database-mapping; GSC unavailable"].map(csvCell).join(","));
      }
    }
    for (const row of data.products) {
      const sourceId = row.sku ?? `item-${row.id}`;
      const oldPath = `/accessories/${encodeURIComponent(String(sourceId))}`;
      const targetPath = productPath(String(row.category), String(row.name), Number(row.id));
      repairCsv.push(["product", sourceId, oldPath, targetPath, "Existing SKU route", "candidate-only-no-redirect", "unknown", row.updatedAt].map(csvCell).join(","));
      linkCsv.push(["product", sourceId, oldPath, targetPath, "unknown", "database-mapping; GSC unavailable"].map(csvCell).join(","));
    }
    await writeFile(`${outputDir}/urls.csv`, repairCsv.join("\n") + "\n", { mode: 0o600 });
    await writeFile(`${outputDir}/links.csv`, linkCsv.join("\n") + "\n", { mode: 0o600 });
    console.log(JSON.stringify({ outputDir, repairRows: data.repairCoverage.length, productRows: data.products.length, counts: (report as { counts: unknown }).counts }));
  }, { timeout: 15000 });
}

main().finally(() => prisma.$disconnect());
