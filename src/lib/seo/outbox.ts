import type { Prisma } from "@/generated/prisma/client";

/** Call inside the catalog write transaction. Enable only after the SeoOutbox migration exists. */
export async function enqueueLiveSeoPage(tx: Prisma.TransactionClient, kind: "repair" | "product", sourceId: string, sourceVersion: string, action = "update") {
  if (process.env.SEO_OUTBOX_ENABLED !== "true") return false;
  const page = await tx.seoPage.findUnique({ where: { kind_sourceId: { kind, sourceId } }, select: { path: true, state: true } });
  if (!page || page.state !== "live") return false;
  const eventKey = `${kind}:${sourceId}:${sourceVersion}:${action}`;
  await tx.seoOutbox.upsert({ where: { eventKey }, create: { eventKey, path: page.path, action, sourceVersion }, update: {} });
  return true;
}
