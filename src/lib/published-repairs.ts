import { prisma } from "./prisma";
import { listRepairOffers } from "./catalog/queries";

export async function publishedRepairs() {
  const rows = await listRepairOffers();
  return rows.map((row) => {
    const title = [
      row.repairService.deviceModel.name,
      row.repairService.repairType.nameEn,
      row.merchant.name,
    ].join(" · ");
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, "") +
      "-" +
      row.id;
    return { ...row, price: Number(row.price), title, slug };
  });
}
