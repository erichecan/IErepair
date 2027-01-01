type ListingShop = {
  name: string;
  address: string | null;
  phone: string | null;
  merchantHours?: Array<{ dayOfWeek: number }>;
};

export function isStoreListingReady(shop: ListingShop) {
  const realAddress = Boolean(shop.address?.trim()) && !/preview|to be confirmed|tbc/i.test(shop.address ?? "");
  const realName = !/preview|to be confirmed|tbc/i.test(shop.name);
  const hasFullHours = new Set(shop.merchantHours?.map((hour) => hour.dayOfWeek) ?? []).size === 7;
  return realName && realAddress && Boolean(shop.phone?.trim()) && hasFullHours;
}
