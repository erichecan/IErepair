export function slugSegment(value: string) {
  return value.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "item";
}

function boundedSegment(value: string, maxLength: number) {
  return slugSegment(value).slice(0, maxLength).replace(/-$/, "");
}

export function repairPath(brand: string, model: string, fault: string, modelId: number, serviceId: number) {
  return "/repairs/models/" + [
    boundedSegment(brand, 16),
    boundedSegment(model, 23) + "-" + modelId,
    boundedSegment(fault, 19) + "-" + serviceId,
  ].join("/");
}

export function productPath(category: string, name: string, id: number) {
  return `/products/${boundedSegment(category, 30)}/${boundedSegment(name, 44)}-${id}`;
}

export function legacyRepairSlug(model: string, fault: string, store: string, offerId: number) {
  const title = [model, fault, store].join(" · ");
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "") + "-" + offerId;
}
