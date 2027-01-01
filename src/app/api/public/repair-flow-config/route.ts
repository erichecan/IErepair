import { prisma } from "@/lib/prisma";
import { DEFAULT_REPAIR_FLOW_CONFIG } from "@/lib/repair-flow-config";
export const dynamic = "force-dynamic";

export async function GET() {
  const row = await prisma.siteContent.findUnique({ where: { key: "repair.flow.config" } });
  return Response.json({ config: row?.value ?? DEFAULT_REPAIR_FLOW_CONFIG });
}
