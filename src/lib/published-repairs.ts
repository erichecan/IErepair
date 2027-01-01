import { prisma } from "./prisma";

export async function publishedRepairs() {
  const rows = await prisma.merchantService.findMany({
    where: {
      isActive: true,
      price: { gt: 0 },
      merchant: { isActive: true, address: { not: null } },
      repairService: { isActive: true },
    },
    select: {
      id: true,
      price: true,
      updatedAt: true,
      merchant: { select: { id: true, name: true, address: true } },
      repairService: {
        select: {
          id: true,
          durationMinutes: true,
          deviceModel: { select: { name: true } },
          repairType: { select: { nameEn: true } },
        },
      },
    },
  });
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
    return { ...row, title, slug };
  });
}
