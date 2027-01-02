import { createHash } from "node:crypto";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listRepairCatalogServices } from "@/lib/catalog/queries";
import { selectRepairPreview } from "@/lib/seo/preview-selection";
import { createRepairDrafts } from "../../../../../../scripts/seo/repair-content";

export const dynamic = "force-dynamic";

export async function GET() {
  await requireAdminSession();
  try {
    const batches = await prisma.seoBatch.findMany({
      orderBy: { createdAt: "desc" }, take: 50,
      include: { _count: { select: { items: true } } },
    });
    return Response.json({ batches, releaseEnabled: process.env.SEO_RELEASE_ENABLED === "true" });
  } catch {
    return Response.json({ error: "SEO workflow tables are unavailable; apply the approved SEO database migration first" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  await requireAdminSession();
  const input = await request.json().catch(() => null) as { limit?: number } | null;
  const limit = input?.limit ?? 50;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return Response.json({ error: "limit must be an integer from 1 to 100" }, { status: 400 });
  }
  try {
    const services = await listRepairCatalogServices();
    const candidates = services.filter((service) => service.merchantServices.length === 3);
    const selected = selectRepairPreview(candidates.map((service) => ({ id: service.id, brand: service.deviceModel.brand.name, model: service.deviceModel.name, fault: service.repairType.nameEn })), limit);
    const batch = await prisma.seoBatch.create({ data: { kind: "repair", sampleSeed: createHash("sha256").update(`ierepair-review:${Date.now()}`).digest("hex").slice(0, 16) } });
    const created = await createRepairDrafts(batch.id, limit, selected.map((row) => row.id));
    return Response.json({ batchId: batch.id, created, selectedIds: selected.map((row) => row.id), releaseEnabled: process.env.SEO_RELEASE_ENABLED === "true" }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not create repair batch" }, { status: 503 });
  }
}
