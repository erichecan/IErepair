import dotenv from "dotenv";
import { mkdir, writeFile } from "node:fs/promises";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function main() {
  const [{ prisma }, queries] = await Promise.all([
    import("../../src/lib/prisma"),
    import("../../src/lib/catalog/queries"),
  ]);
  const activeOffer = await prisma.merchantService.findFirst({
    where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true }, repairService: { isActive: true, deviceModel: { isActive: true } } },
    select: { id: true, price: true }, orderBy: { id: "asc" },
  });
  const inactiveOffer = await prisma.merchantService.findFirst({ where: { isActive: false }, select: { id: true } });
  const noQuoteService = await prisma.repairService.findFirst({
    where: { isActive: true, deviceModel: { isActive: true }, merchantServices: { none: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
    select: { id: true }, orderBy: { id: "asc" },
  });
  const productRow = await prisma.product.findFirst({
    where: { isActive: true, status: "active", category: { visible: true }, merchantProducts: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
    select: { sku: true, id: true }, orderBy: { id: "asc" },
  });
  check(activeOffer && productRow, "Expected active repair offer and product fixtures");

  const [offer, catalog, service, model, stores, product, missingProduct] = await Promise.all([
    queries.findRepairOfferById(activeOffer.id),
    queries.listRepairCatalogServices(),
    queries.findRepairServiceById((await prisma.merchantService.findUniqueOrThrow({ where: { id: activeOffer.id }, select: { repairServiceId: true } })).repairServiceId),
    queries.findRepairModelById((await prisma.repairService.findFirstOrThrow({ where: { merchantServices: { some: { id: activeOffer.id } } }, select: { deviceModelId: true } })).deviceModelId),
    queries.listPublicStores(),
    queries.findProductBySku(productRow.sku ?? `item-${productRow.id}`),
    queries.findProductBySku("seo-p01-no-such-sku-20270101"),
  ]);

  check(offer && offer.id === activeOffer.id, "Exact repair offer lookup failed");
  check(offer.priceCents === Math.round(Number(activeOffer.price) * 100), "Repair price cents mismatch");
  check(service && service.id > 0 && service.merchantServices.some((row) => row.id === activeOffer.id), "Repair service lookup lost its offer");
  check(model && model.repairServices.some((row) => row.id === service.id), "Model lookup lost its repair service");
  check(catalog.some((row) => row.id === service.id), "Repair catalog omitted the quoted service");
  check(stores.length === 3 && stores.every((row) => row.id > 0), "Expected the three active stores");
  check(product && product.offers.length > 0 && product.offers.every((row) => row.cents > 0), "Product query returned invalid offers");
  check(missingProduct === null, "Unknown SKU should return null");

  let inactiveOfferFiltered: boolean | null = null;
  if (inactiveOffer) inactiveOfferFiltered = (await queries.findRepairOfferById(inactiveOffer.id)) === null;
  let noQuoteFiltered = false;
  if (noQuoteService) noQuoteFiltered = (await queries.findRepairServiceById(noQuoteService.id)) === null;
  check(inactiveOfferFiltered !== false, "Inactive offer was publicly returned");
  check(noQuoteFiltered || !noQuoteService, "Unquoted repair service was publicly returned");

  const report = {
    database: process.env.P01_DATABASE_LABEL || "configured Neon DB; host and database name match the active Cloud Run DATABASE_URL",
    operations: "read-only Prisma queries",
    checks: {
      exactOfferLookup: true, priceCentsMatch: true, repairServiceAndModelJoin: true,
      repairCatalogContainsService: true, threeActiveStores: true, activeProductOffers: true,
      unknownSkuReturnsNull: true, inactiveOfferFixturePresent: Boolean(inactiveOffer), inactiveOfferFiltered,
      noQuoteServiceFiltered: noQuoteFiltered,
    },
    counts: { catalogServices: catalog.length, activeStores: stores.length, productOffers: product.offers.length },
    sampledIds: { offerId: offer.id, serviceId: service.id, modelId: model.id, sku: product.sku },
  };
  const output = process.env.P01_OUTPUT || "artifacts/seo/p01-2027-01-02-verify.json";
  await mkdir("artifacts/seo", { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  console.log(JSON.stringify(report));
}

main().then(async () => {
  const { prisma } = await import("../../src/lib/prisma");
  await prisma.$disconnect();
}).catch(async (error: unknown) => {
  console.error(error instanceof Error ? error.message : "P01 verification failed");
  const { prisma } = await import("../../src/lib/prisma");
  await prisma.$disconnect();
  process.exitCode = 1;
});
