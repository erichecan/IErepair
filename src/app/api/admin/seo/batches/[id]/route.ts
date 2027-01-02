import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { scoreRepairDraft, type RepairDraft } from "@/lib/seo/quality";
import { createHash } from "node:crypto";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  await requireAdminSession();
  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) return Response.json({ error: "Invalid batch id" }, { status: 400 });
  try {
    const batch = await prisma.seoBatch.findUnique({
      where: { id },
      include: {
        items: {
          orderBy: { pageId: "asc" },
          include: { page: { include: { revisions: { orderBy: { version: "desc" }, take: 1 } } } },
        },
      },
    });
    if (!batch) return Response.json({ error: "Batch not found" }, { status: 404 });
    return Response.json({ batch, releaseEnabled: process.env.SEO_RELEASE_ENABLED === "true" });
  } catch {
    return Response.json({ error: "SEO workflow tables are unavailable; apply the approved SEO database migration first" }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: Context) {
  const session = await requireAdminSession();
  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) return Response.json({ error: "Invalid batch id" }, { status: 400 });
  const payload = await request.json().catch(() => null) as { action?: string; pageId?: number; draft?: RepairDraft; decision?: "approve" | "reject" } | null;
  if (!payload?.action) return Response.json({ error: "action is required" }, { status: 400 });
  const data = payload!;
  if (data.action === "sample") {
    const batch = await prisma.seoBatch.findUnique({ where: { id }, include: { items: true } });
    if (!batch) return Response.json({ error: "Batch not found" }, { status: 404 });
    const eligible = batch.items.filter((item) => (item.checksJson as { passed?: boolean }).passed === true);
    const count = eligible.length ? Math.ceil(eligible.length / 10) : 0;
    const pageIds = eligible.map((item) => ({ item, hash: createHash("sha256").update(`${batch.sampleSeed}:${item.pageId}`).digest("hex") })).sort((a, b) => a.hash.localeCompare(b.hash)).slice(0, count).map(({ item }) => item.pageId);
    await prisma.$transaction(async (tx) => {
      await tx.seoBatch.update({ where: { id }, data: { state: "sampled" } });
      if (pageIds.length) await tx.seoPage.updateMany({ where: { id: { in: pageIds }, candidateRevisionId: { not: null } }, data: { state: "sampled" } });
    });
    return Response.json({ ok: true, samplePageIds: pageIds, eligible: eligible.length });
  }
  if (data.action === "release") {
    if (process.env.SEO_RELEASE_ENABLED !== "true") return Response.json({ error: "Release is closed: SEO_RELEASE_ENABLED is not true" }, { status: 423 });
    const batch = await prisma.seoBatch.findUnique({ where: { id }, include: { items: { include: { page: true } } } });
    if (!batch) return Response.json({ error: "Batch not found" }, { status: 404 });
    const bad = batch.items.filter((item) => (item.checksJson as { passed?: boolean }).passed !== true || (item.checksJson as { reviewDecision?: string }).reviewDecision === "rejected" || item.page.candidateRevisionId !== item.targetRevisionId);
    if (batch.kind !== "repair" || batch.state !== "sampled" || !batch.items.length || bad.length) return Response.json({ error: "Release blocked: batch must be sampled and every current draft must pass quality checks" }, { status: 409 });
    const recentlyPublished = await prisma.seoBatch.count({ where: { kind: batch.kind, publishedAt: { gte: new Date(Date.now() - 14 * 86400000) }, id: { not: id } } });
    if (recentlyPublished) return Response.json({ error: "Release blocked by the 14-day batch interval" }, { status: 409 });
    const missingReview = await Promise.all(batch.items.map(async (item) => {
      if (item.page.state !== "sampled") return false;
      const revision = await prisma.seoRevision.findUnique({ where: { id: item.targetRevisionId }, select: { reviewer: true, reviewedAt: true } });
      return !revision?.reviewer || !revision.reviewedAt;
    }));
    if (missingReview.some(Boolean)) return Response.json({ error: "Every sampled page must be reviewed before release" }, { status: 409 });
    await prisma.$transaction(async (tx) => {
      for (const item of batch.items) {
        await tx.seoPage.update({ where: { id: item.pageId }, data: { state: "live", liveRevisionId: item.targetRevisionId, candidateRevisionId: null, publishedAt: new Date() } });
        await tx.seoOutbox.upsert({ where: { eventKey: `release:${id}:${item.pageId}` }, create: { eventKey: `release:${id}:${item.pageId}`, path: item.targetPath, action: "publish", sourceVersion: String(item.targetRevisionId) }, update: {} });
      }
      await tx.seoBatch.update({ where: { id }, data: { state: "live", approvedBy: session.email, publishedAt: new Date() } });
    }, { isolationLevel: "Serializable", timeout: 30000 });
    return Response.json({ ok: true, released: batch.items.length });
  }
  if (data.action === "revert") {
    const batch = await prisma.seoBatch.findUnique({ where: { id } });
    if (!batch?.publishedAt) return Response.json({ error: "Only a published batch can be reverted" }, { status: 409 });
    const items = await prisma.seoBatchItem.findMany({ where: { batchId: id } });
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const page = await tx.seoPage.findUniqueOrThrow({ where: { id: item.pageId } });
        if (page.liveRevisionId !== item.targetRevisionId) throw new Error(`Page ${item.pageId} changed after release; revert cancelled`);
        await tx.seoPage.update({ where: { id: item.pageId }, data: { state: item.previousState, liveRevisionId: item.previousRevisionId, candidateRevisionId: item.targetRevisionId, publishedAt: item.previousRevisionId ? page.publishedAt : null } });
        await tx.seoOutbox.upsert({ where: { eventKey: `revert:${id}:${item.pageId}` }, create: { eventKey: `revert:${id}:${item.pageId}`, path: item.targetPath, action: "revert", sourceVersion: String(item.previousRevisionId ?? "removed") }, update: {} });
      }
      await tx.seoBatch.update({ where: { id }, data: { state: "held" } });
    }, { isolationLevel: "Serializable", timeout: 30000 });
    return Response.json({ ok: true, reverted: items.length });
  }
  if (!Number.isSafeInteger(data.pageId) || (data.pageId ?? 0) < 1 || !["review", "edit"].includes(data.action ?? "")) return Response.json({ error: "Expected action=review or edit and a valid pageId" }, { status: 400 });
  const item = await prisma.seoBatchItem.findUnique({ where: { batchId_pageId: { batchId: id, pageId: data.pageId! } }, include: { page: true } });
  if (!item) return Response.json({ error: "Batch item not found" }, { status: 404 });
  const checks = item.checksJson as { passed?: boolean };
  if (data.action === "review" && item.page.state !== "sampled") return Response.json({ error: "Only sampled pages can be approved or rejected" }, { status: 409 });
  if (!checks.passed || item.page.candidateRevisionId !== item.targetRevisionId) {
    if (data.action === "review") return Response.json({ error: "Candidate failed checks or is stale" }, { status: 409 });
  }
  if (data.action === "edit") {
    const draft = data.draft;
    if (!draft || typeof draft.answer !== "string" || !Array.isArray(draft.blocks) || !Array.isArray(draft.faq)) return Response.json({ error: "Invalid draft shape" }, { status: 400 });
    if (draft.blocks.some((block) => !block || typeof block.heading !== "string" || typeof block.body !== "string" || !Array.isArray(block.factIds) || block.factIds.some((factId) => typeof factId !== "string")) || draft.faq.some((faq) => !faq || typeof faq.question !== "string" || typeof faq.answer !== "string" || !Array.isArray(faq.factIds) || faq.factIds.some((factId) => typeof factId !== "string"))) return Response.json({ error: "Draft contains invalid blocks or FAQ entries" }, { status: 400 });
    if (draft.blocks.length > 8 || draft.faq.length < 4 || draft.faq.length > 6 || [draft.answer, ...draft.blocks.map((block) => block.body), ...draft.faq.map((faq) => faq.answer)].some((text) => typeof text !== "string" || text.length > 5000)) return Response.json({ error: "Draft exceeds editorial limits" }, { status: 400 });
    const service = await prisma.repairService.findUnique({ where: { id: Number(item.page.sourceId) }, select: { id: true, deviceModelId: true, deviceModel: { select: { name: true, brand: { select: { name: true } } } }, repairType: { select: { nameEn: true } }, merchantServices: { where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } }, select: { id: true, price: true, merchant: { select: { address: true } } } } } });
    if (!service || !service.merchantServices.length) return Response.json({ error: "Repair facts are no longer available" }, { status: 409 });
    const serviceFacts = [`service:${service.id}`, `model:${service.deviceModelId}`, ...service.merchantServices.flatMap((offer) => [`offer:${offer.id}:price`, `store:${offer.id}:name`])];
    const suppliedValues = [service.deviceModel.name, service.deviceModel.brand.name, service.repairType.nameEn, ...service.merchantServices.flatMap((offer) => [offer.merchant.address ?? "", Number(offer.price).toFixed(2), `EUR ${Number(offer.price).toFixed(2)}`])];
    const peers = await prisma.seoRevision.findMany({ where: { page: { kind: "repair", id: { not: item.pageId } } }, select: { blocksJson: true, faqJson: true }, take: 100 });
    const peerText = peers.map((peer) => JSON.stringify([peer.blocksJson, peer.faqJson]));
    const metrics = scoreRepairDraft({ draft, peers: peerText, peerFacts: [], suppliedValues, serviceFacts });
    const [latest, sourceRevision] = await Promise.all([
      prisma.seoRevision.aggregate({ where: { pageId: item.pageId }, _max: { version: true } }),
      prisma.seoRevision.findUniqueOrThrow({ where: { id: item.targetRevisionId }, select: { factsHash: true } }),
    ]);
    const revision = await prisma.seoRevision.create({ data: { pageId: item.pageId, version: (latest._max.version ?? 0) + 1, factsHash: sourceRevision.factsHash, templateVersion: "repair-v1", promptVersion: "editor-v1", blocksJson: draft.blocks, faqJson: draft.faq, metricsJson: { ...metrics, answer: draft.answer }, checksJson: metrics } });
    await prisma.$transaction([
      prisma.seoPage.update({ where: { id: item.pageId }, data: { candidateRevisionId: revision.id, state: metrics.passed ? "checked" : "held" } }),
      prisma.seoBatchItem.update({ where: { batchId_pageId: { batchId: id, pageId: item.pageId } }, data: { targetRevisionId: revision.id, checksJson: metrics } }),
      prisma.seoBatch.update({ where: { id }, data: { state: "draft" } }),
    ]);
    return Response.json({ ok: true, pageId: item.pageId, revisionId: revision.id, metrics, passed: metrics.passed });
  }
  const decision = data.decision ?? "approve";
  if (decision !== "approve" && decision !== "reject") return Response.json({ error: "decision must be approve or reject" }, { status: 400 });
  const reviewChecks = { ...(item.checksJson as Record<string, unknown>), reviewDecision: decision === "approve" ? "approved" : "rejected" };
  await prisma.$transaction([
    prisma.seoRevision.update({ where: { id: item.targetRevisionId }, data: { reviewer: session.email, reviewedAt: new Date() } }),
    prisma.seoBatchItem.update({ where: { batchId_pageId: { batchId: id, pageId: item.pageId } }, data: { checksJson: reviewChecks } }),
    ...(decision === "reject" ? [prisma.seoPage.update({ where: { id: item.pageId }, data: { state: "held" } })] : []),
  ]);
  return Response.json({ ok: true, pageId: item.pageId, reviewer: session.email, decision });
}
