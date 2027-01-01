import Link from "next/link";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import { prisma } from "@/lib/prisma";
import { shopItems } from "@/lib/shop";
import { settings } from "@/lib/retail-settings";
import Basket from "./basket";
import RepairCart from "./repair-cart";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ repairServiceId?: string }> }) {
  const repairServiceId = Number((await searchParams).repairServiceId);
  if (repairServiceId > 0) {
    const service = await prisma.repairService.findFirst({
      where: { id: repairServiceId, isActive: true },
      include: {
        deviceModel: { include: { brand: true } },
        repairType: true,
        merchantServices: {
          where: { isActive: true, merchant: { isActive: true } },
          include: {
            merchant: {
              select: {
                id: true,
                name: true,
                address: true,
                merchantHours: { select: { dayOfWeek: true, isClosed: true, openTime: true, closeTime: true } },
              },
            },
          },
        },
      },
    });
    if (service) {
      const item = { repairServiceId: service.id, model: service.deviceModel.name, brand: service.deviceModel.brand.name, repair: service.repairType.nameEn, duration: service.durationMinutes, offers: service.merchantServices.map((offer) => ({ storeId: offer.merchantId, store: offer.merchant.name, address: offer.merchant.address, price: Number(offer.price), hours: offer.merchant.merchantHours })) };
      return <><RepairSiteHeader /><main className="fonfix-cart-page"><RepairCart item={item} /></main><RepairSiteFooter /></>;
    }
  }
  const s = await settings();
  return (
    <>
      <RepairSiteHeader />
      <main className="fonfix-cart-page local-shop checkout basket-page">
        <div className="checkout-heading">
          <p><Link href="/">Home</Link> / Basket</p>
          <h1>Your basket</h1>
          <span>Review your items and choose a local shop before checkout.</span>
        </div>
        <Basket
          items={await shopItems()}
          rates={{
            standard: s.standard,
            express: s.express,
            freeAt: s.freeAt,
            giftAt: s.giftAt,
            giftActive: s.giftActive && Date.parse(s.ends) > Date.now(),
            code: s.code,
            percent: Date.parse(s.ends) > Date.now() ? s.discountPercent : 0,
          }}
          deliveryEnabled={Boolean(
            process.env.STRIPE_SECRET_KEY &&
            process.env.STRIPE_WEBHOOK_SECRET &&
            process.env.SITE_URL,
          )}
          mode="review"
        />
      </main>
      <RepairSiteFooter />
    </>
  );
}
