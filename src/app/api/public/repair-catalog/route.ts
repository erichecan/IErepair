import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";

export async function GET() {
  const services = await prisma.repairService.findMany({
    where: { isActive: true, deviceModel: { isActive: true }, merchantServices: { some: { isActive: true, merchant: { isActive: true } } } },
    orderBy: [{ deviceModel: { brand: { category: { sortOrder: "asc" } } } }, { deviceModel: { brand: { sortOrder: "asc" } } }, { deviceModel: { year: "desc" } }, { deviceModel: { name: "asc" } }, { repairType: { sortOrder: "asc" } }],
    include: { deviceModel: { include: { brand: { include: { category: true } } } }, repairType: true, merchantServices: { where: { isActive: true, merchant: { isActive: true } }, include: { merchant: { select: { id: true, name: true, address: true, eircode: true, phone: true, merchantHours: true } } } } },
  });
  const categories = new Map<number, { id: number; slug: string; name: string; nameEn: string; brands: Map<number, { id: number; name: string; models: Map<number, { id: number; name: string; year: number | null; repairs: Array<Record<string, unknown>> }> }> }>();
  for (const service of services) {
    const category = service.deviceModel.brand.category;
    if (!categories.has(category.id)) categories.set(category.id, { id: category.id, slug: category.slug, name: category.name, nameEn: category.nameEn, brands: new Map() });
    const categoryNode = categories.get(category.id)!;
    const brand = service.deviceModel.brand;
    if (!categoryNode.brands.has(brand.id)) categoryNode.brands.set(brand.id, { id: brand.id, name: brand.name, models: new Map() });
    const brandNode = categoryNode.brands.get(brand.id)!;
    const model = service.deviceModel;
    if (!brandNode.models.has(model.id)) brandNode.models.set(model.id, { id: model.id, name: model.name, year: model.year, repairs: [] });
    const modelNode = brandNode.models.get(model.id)!;
    const prices = service.merchantServices.map((offer) => Number(offer.price));
    modelNode.repairs.push({ repairServiceId: service.id, repairTypeId: service.repairTypeId, name: service.repairType.name, nameEn: service.repairType.nameEn, durationMinutes: service.durationMinutes, priceMin: Math.min(...prices), priceMax: Math.max(...prices), offers: service.merchantServices.map((offer) => ({ storeId: offer.merchantId, store: offer.merchant.name, address: offer.merchant.address, eircode: offer.merchant.eircode, phone: offer.merchant.phone, price: Number(offer.price), hours: offer.merchant.merchantHours.map((hour) => ({ dayOfWeek: hour.dayOfWeek, isClosed: hour.isClosed, openTime: hour.openTime, closeTime: hour.closeTime })) })) });
  }
  return Response.json({ categories: [...categories.values()].map((category) => ({ ...category, brands: [...category.brands.values()].map((brand) => ({ ...brand, models: [...brand.models.values()] })) })) });
}
