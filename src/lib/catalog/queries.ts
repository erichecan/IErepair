import { prisma } from "@/lib/prisma";
import { settings } from "@/lib/retail-settings";

const moneyCents = (value: unknown) => Math.round(Number(value) * 100);

export async function findProductBySku(requestedSku: string) {
  const row = await prisma.product.findFirst({
    where: { OR: [{ sku: requestedSku }, ...(requestedSku.startsWith("item-") && /^item-\d+$/.test(requestedSku) ? [{ id: Number(requestedSku.slice(5)) }] : [])], isActive: true, status: "active", category: { visible: true } },
    include: { category: true, merchantProducts: { where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } }, select: { id: true, available: true, price: true, updatedAt: true, merchant: { select: { id: true, name: true, address: true, eircode: true } } } } },
  });
  if (!row) return null;
  const { variants } = await settings();
  const sku = row.sku ?? `item-${row.id}`;
  return {
    sku, variant: variants.find((variant) => variant.sku === sku) ?? null, name: row.nameEn || row.name,
    categorySlug: row.category.slug, category: row.category.nameEn,
    categoryImageUrl: row.category.imageUrl, images: row.images,
    brand: row.brand || (row.nameEn || row.name).split(" ")[0], image: row.images[0] || null,
    description: row.description,
    offers: row.merchantProducts.map((offer) => ({ id: offer.id, shop: offer.merchant.name, shopId: offer.merchant.id, address: offer.merchant.address, eircode: offer.merchant.eircode, cents: moneyCents(offer.price), available: offer.available, updatedAt: offer.updatedAt })),
  };
}

export async function findRepairOfferById(id: number) {
  const row = await prisma.merchantService.findFirst({
    where: { id, isActive: true, price: { gt: 0 }, merchant: { isActive: true }, repairService: { isActive: true, deviceModel: { isActive: true } } },
    select: { id: true, price: true, updatedAt: true, merchant: { select: { id: true, name: true, address: true } }, repairService: { select: { id: true, durationMinutes: true, deviceModel: { select: { name: true, brand: { select: { name: true } } } }, repairType: { select: { nameEn: true } } } } },
  });
  if (!row) return null;
  const title = [row.repairService.deviceModel.name, row.repairService.repairType.nameEn, row.merchant.name].join(" · ");
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "") + `-${row.id}`;
  return { ...row, title, slug, priceCents: moneyCents(row.price) };
}

export async function listRepairOffers() {
  return prisma.merchantService.findMany({
    where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true }, repairService: { isActive: true, deviceModel: { isActive: true } } },
    select: { id: true, price: true, updatedAt: true, merchant: { select: { id: true, name: true, address: true } }, repairService: { select: { id: true, durationMinutes: true, deviceModel: { select: { name: true, brand: { select: { name: true } } } }, repairType: { select: { nameEn: true } } } } },
    orderBy: { id: "asc" },
  });
}

export async function listRepairCatalogServices() {
  return prisma.repairService.findMany({
    where: { isActive: true, deviceModel: { isActive: true }, merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
    orderBy: [{ deviceModel: { brand: { category: { sortOrder: "asc" } } } }, { deviceModel: { brand: { sortOrder: "asc" } } }, { deviceModel: { year: "desc" } }, { deviceModel: { name: "asc" } }, { repairType: { sortOrder: "asc" } }],
    include: { deviceModel: { include: { brand: { include: { category: true } } } }, repairType: true, merchantServices: { where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } }, include: { merchant: { select: { id: true, name: true, address: true, eircode: true, phone: true, merchantHours: true } } } } },
  });
}

export async function listPublicStores() {
  return prisma.merchant.findMany({ where: { isActive: true }, select: { id: true, name: true, address: true, eircode: true, phone: true, mapUrl: true, merchantHours: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
}

export async function findRepairModelById(modelId: number) {
  return prisma.deviceModel.findFirst({
    where: { id: modelId, isActive: true },
    select: {
      id: true, name: true, year: true, imageUrl: true,
      brand: { select: { name: true, slug: true, category: { select: { nameEn: true, slug: true } } } },
      repairServices: {
        where: { isActive: true, merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
        select: {
          id: true, durationMinutes: true, updatedAt: true,
          repairType: { select: { nameEn: true } },
          merchantServices: {
            where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } },
            select: { id: true, merchantId: true, price: true, updatedAt: true, merchant: { select: { name: true, address: true } } },
            orderBy: { merchantId: "asc" },
          },
        },
        orderBy: { repairType: { sortOrder: "asc" } },
      },
    },
  });
}

export async function findRepairServiceById(serviceId: number) {
  return prisma.repairService.findFirst({
    where: { id: serviceId, isActive: true, deviceModel: { isActive: true }, merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
    select: {
      id: true, deviceModel: { select: { id: true, name: true, brand: { select: { name: true, slug: true } } } },
      repairType: { select: { nameEn: true } },
      merchantServices: {
        where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } },
        select: { id: true, merchantId: true, price: true, updatedAt: true, merchant: { select: { name: true, address: true } } },
        orderBy: { merchantId: "asc" },
      },
    },
  });
}

export async function listSameFaultRepairs(serviceId: number, limit = 6) {
  const current = await prisma.repairService.findFirst({ where: { id: serviceId }, select: { repairTypeId: true, deviceModelId: true } });
  if (!current) return [];
  return prisma.repairService.findMany({
    where: { id: { not: serviceId }, repairTypeId: current.repairTypeId, deviceModelId: { not: current.deviceModelId }, isActive: true, deviceModel: { isActive: true }, merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
    select: { id: true, deviceModel: { select: { id: true, name: true, brand: { select: { name: true, slug: true } } } }, repairType: { select: { nameEn: true } } },
    orderBy: { id: "asc" }, take: limit,
  });
}
