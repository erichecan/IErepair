import { prisma } from "@/lib/prisma";
import { productPath, repairPath } from "@/lib/seo/paths";
import { siteOrigin } from "@/lib/seo/origin";

export type PublicPage = { limit: number; after: number | null };

export function parsePublicPage(url: URL): PublicPage | Response {
  const rawLimit = url.searchParams.get("limit") ?? "20";
  const rawAfter = url.searchParams.get("after");
  const limit = Number(rawLimit);
  const after = rawAfter === null ? null : Number(rawAfter);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) return Response.json({ ok: false, error: { code: "INVALID_LIMIT", message: "limit must be an integer from 1 to 100" } }, { status: 400 });
  if (after !== null && (!Number.isSafeInteger(after) || after < 1)) return Response.json({ ok: false, error: { code: "INVALID_CURSOR", message: "after must be a positive integer" } }, { status: 400 });
  return { limit, after };
}

export function publicUrl(path: string) {
  const origin = siteOrigin();
  return origin ? new URL(path, origin).href : path;
}

function pageArgs(page: PublicPage) {
  return { take: page.limit + 1, ...(page.after ? { cursor: { id: page.after }, skip: 1 } : {}) };
}

function nextPage<T extends { id: number }>(rows: T[], limit: number) {
  const hasNext = rows.length > limit;
  const visible = hasNext ? rows.slice(0, limit) : rows;
  return { visible, nextCursor: hasNext ? String(visible.at(-1)!.id) : null };
}

const moneyCents = (value: unknown) => Math.round(Number(value) * 100);

export async function publicRepairs(url: URL, page: PublicPage) {
  const allowed = new Set(["serviceId", "model", "fault", "brand", "storeId", "limit", "after"]);
  const unknown = [...url.searchParams.keys()].filter((key) => !allowed.has(key));
  if (unknown.length) return Response.json({ ok: false, error: { code: "UNKNOWN_QUERY", message: "Unknown query parameter", details: unknown } }, { status: 400 });
  const rawStoreId = url.searchParams.get("storeId");
  const rawServiceId = url.searchParams.get("serviceId");
  const storeId = rawStoreId === null ? null : Number(rawStoreId);
  const serviceId = rawServiceId === null ? null : Number(rawServiceId);
  if (storeId !== null && (!Number.isSafeInteger(storeId) || storeId < 1)) return Response.json({ ok: false, error: { code: "INVALID_STORE", message: "storeId must be a positive integer" } }, { status: 400 });
  if (serviceId !== null && (!Number.isSafeInteger(serviceId) || serviceId < 1)) return Response.json({ ok: false, error: { code: "INVALID_SERVICE", message: "serviceId must be a positive integer" } }, { status: 400 });
  const model = url.searchParams.get("model")?.trim();
  const fault = url.searchParams.get("fault")?.trim();
  const brand = url.searchParams.get("brand")?.trim();
  const rows = await prisma.repairService.findMany({
    where: {
      isActive: true,
      ...(serviceId ? { id: serviceId } : {}),
      deviceModel: { isActive: true, ...(model ? { name: { equals: model, mode: "insensitive" } } : {}), ...(brand ? { brand: { name: { equals: brand, mode: "insensitive" } } } : {}) },
      ...(fault ? { repairType: { nameEn: { equals: fault, mode: "insensitive" } } } : {}),
      merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true }, ...(storeId ? { merchantId: storeId } : {}) } },
    },
    orderBy: { id: "asc" }, ...pageArgs(page),
    select: {
      id: true, updatedAt: true,
      deviceModel: { select: { id: true, name: true, brand: { select: { name: true, slug: true } } } },
      repairType: { select: { nameEn: true } },
      merchantServices: { where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true }, ...(storeId ? { merchantId: storeId } : {}) }, orderBy: { merchantId: "asc" }, select: { id: true, merchantId: true, price: true, updatedAt: true, merchant: { select: { id: true, name: true } } } },
    },
  });
  const { visible, nextCursor } = nextPage(rows, page.limit);
  const items = visible.map((row) => {
    const path = repairPath(row.deviceModel.brand.slug, row.deviceModel.name, row.repairType.nameEn, row.deviceModel.id, row.id);
    const updatedAt = new Date(Math.max(row.updatedAt.getTime(), ...row.merchantServices.map((offer) => offer.updatedAt.getTime())));
    return {
      serviceId: row.id, modelId: row.deviceModel.id, brand: row.deviceModel.brand.name,
      model: row.deviceModel.name, fault: row.repairType.nameEn,
      durationMinutes: null, warranty: null, updatedAt: updatedAt.toISOString(), url: publicUrl(path),
      offers: row.merchantServices.map((offer) => ({
        storeId: offer.merchantId, store: offer.merchant.name, currency: "EUR",
        priceCents: moneyCents(offer.price), updatedAt: offer.updatedAt.toISOString(),
        bookingUrl: publicUrl(`/repair/booking?mode=in_store&repairServiceId=${row.id}&merchantId=${offer.merchantId}`),
      })),
    };
  });
  return Response.json({ ok: true, version: "v1", items, nextCursor, updatedAt: new Date().toISOString() });
}

export async function publicProducts(url: URL, page: PublicPage) {
  const allowed = new Set(["sku", "category", "storeId", "limit", "after"]);
  const unknown = [...url.searchParams.keys()].filter((key) => !allowed.has(key));
  if (unknown.length) return Response.json({ ok: false, error: { code: "UNKNOWN_QUERY", message: "Unknown query parameter", details: unknown } }, { status: 400 });
  const rawStoreId = url.searchParams.get("storeId");
  const storeId = rawStoreId === null ? null : Number(rawStoreId);
  if (storeId !== null && (!Number.isSafeInteger(storeId) || storeId < 1)) return Response.json({ ok: false, error: { code: "INVALID_STORE", message: "storeId must be a positive integer" } }, { status: 400 });
  const sku = url.searchParams.get("sku")?.trim();
  const category = url.searchParams.get("category")?.trim();
  const rows = await prisma.product.findMany({
    where: {
      isActive: true, status: "active", category: { visible: true, ...(category ? { slug: { equals: category, mode: "insensitive" } } : {}) },
      ...(sku ? { sku: { equals: sku } } : {}),
      merchantProducts: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true }, ...(storeId ? { merchantId: storeId } : {}) } },
    },
    orderBy: { id: "asc" }, ...pageArgs(page),
    select: {
      id: true, sku: true, name: true, nameEn: true, brand: true, description: true, images: true, updatedAt: true,
      category: { select: { slug: true, nameEn: true } },
      merchantProducts: { where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true }, ...(storeId ? { merchantId: storeId } : {}) }, orderBy: { merchantId: "asc" }, select: { merchantId: true, price: true, updatedAt: true, merchant: { select: { name: true } } } },
    },
  });
  const { visible, nextCursor } = nextPage(rows, page.limit);
  const items = visible.map((row) => {
    const skuValue = row.sku ?? `item-${row.id}`;
    const path = `/accessories/${encodeURIComponent(skuValue)}`;
    const updatedAt = new Date(Math.max(row.updatedAt.getTime(), ...row.merchantProducts.map((offer) => offer.updatedAt.getTime())));
    return {
      sku: skuValue, name: row.nameEn || row.name, category: row.category.slug,
      images: row.images, specs: null, compatibleModels: [], compatibilityStatus: "unverified",
      offers: row.merchantProducts.map((offer) => ({ storeId: offer.merchantId, store: offer.merchant.name, currency: "EUR", priceCents: moneyCents(offer.price), availability: "unknown", available: null, stockVerifiedAt: null, updatedAt: offer.updatedAt.toISOString() })),
      updatedAt: updatedAt.toISOString(), url: publicUrl(path),
    };
  });
  return Response.json({ ok: true, version: "v1", items, nextCursor, updatedAt: new Date().toISOString() });
}

export async function publicStores(url: URL, page: PublicPage) {
  const allowed = new Set(["storeId", "area", "limit", "after"]);
  const unknown = [...url.searchParams.keys()].filter((key) => !allowed.has(key));
  if (unknown.length) return Response.json({ ok: false, error: { code: "UNKNOWN_QUERY", message: "Unknown query parameter", details: unknown } }, { status: 400 });
  const rawStoreId = url.searchParams.get("storeId");
  const storeId = rawStoreId === null ? null : Number(rawStoreId);
  if (storeId !== null && (!Number.isSafeInteger(storeId) || storeId < 1)) return Response.json({ ok: false, error: { code: "INVALID_STORE", message: "storeId must be a positive integer" } }, { status: 400 });
  const area = url.searchParams.get("area")?.trim();
  const rows = await prisma.merchant.findMany({
    where: { isActive: true, ...(storeId ? { id: storeId } : {}), ...(area ? { OR: [{ name: { contains: area, mode: "insensitive" } }, { city: { contains: area, mode: "insensitive" } }, { address: { contains: area, mode: "insensitive" } }] } : {}) },
    orderBy: { id: "asc" }, ...pageArgs(page),
    select: { id: true, name: true, address: true, city: true, eircode: true, phone: true, mapUrl: true, updatedAt: true, merchantHours: { orderBy: { dayOfWeek: "asc" }, select: { dayOfWeek: true, openTime: true, closeTime: true, isClosed: true } } },
  });
  const { visible, nextCursor } = nextPage(rows, page.limit);
  const items = visible.map((row) => ({
    id: row.id, name: row.name, address: row.address, eircode: row.eircode,
    phone: row.phone, hours: row.merchantHours.map((hour) => ({ dayOfWeek: hour.dayOfWeek, open: hour.openTime, close: hour.closeTime, closed: hour.isClosed })),
    timezone: "Europe/Dublin", mapUrl: row.mapUrl, updatedAt: row.updatedAt.toISOString(), url: publicUrl(`/stores/${row.id}`),
  }));
  return Response.json({ ok: true, version: "v1", items, nextCursor, updatedAt: new Date().toISOString() });
}
