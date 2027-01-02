import { createHash } from "node:crypto";
import { prisma } from "../../src/lib/prisma";
import { createRepairDrafts } from "./repair-content";

function requireApply(args: string[]) {
  return args.includes("--apply");
}

function chooseSample<T extends { pageId: number; checksJson: unknown }>(items: T[], seed: string, percent = 10) {
  const eligible = items.filter((item) => (item.checksJson as { passed?: boolean }).passed === true);
  const count = Math.ceil(eligible.length * percent / 100);
  return eligible.map((item) => ({ item, hash: createHash("sha256").update(`${seed}:${item.pageId}`).digest("hex") }))
    .sort((a, b) => a.hash.localeCompare(b.hash))
    .slice(0, count).map(({ item }) => item.pageId);
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const apply = requireApply(args);
  if (command === "batch") {
    const kind = args.find((arg) => arg.startsWith("--kind="))?.slice(7) ?? "repair";
    const batch = await prisma.seoBatch.create({ data: { kind: kind as "repair", sampleSeed: createHash("sha256").update(`${Date.now()}:${kind}`).digest("hex").slice(0, 16) } });
    console.log(JSON.stringify({ batchId: batch.id, kind: batch.kind, state: batch.state, sampleSeed: batch.sampleSeed }));
    return;
  }
  const batchId = Number(args.find((arg) => arg.startsWith("--batch="))?.slice(8));
  if (!Number.isSafeInteger(batchId) || batchId < 1) throw new Error("Pass --batch=<id>");
  const batch = await prisma.seoBatch.findUniqueOrThrow({ where: { id: batchId } });

  if (command === "draft") {
    const limit = Number(args.find((arg) => arg.startsWith("--limit="))?.slice(8) ?? 50);
    if (limit < 1 || limit > 100) throw new Error("Limit must be between 1 and 100");
    if (!apply) { console.log(JSON.stringify({ dryRun: true, batchId, kind: batch.kind, limit })); return; }
    console.log(JSON.stringify({ created: await createRepairDrafts(batchId, limit) }));
    return;
  }

  if (command === "score") {
    const rows = await prisma.seoBatchItem.findMany({ where: { batchId }, select: { pageId: true, checksJson: true, page: { select: { path: true } } } });
    console.log(JSON.stringify({ batchId, itemCount: rows.length, passed: rows.filter((row) => (row.checksJson as { passed?: boolean }).passed).length, items: rows.map((row) => ({ pageId: row.pageId, path: row.page.path, metrics: row.checksJson })) }));
    return;
  }

  if (command === "sample") {
    const rows = await prisma.seoBatchItem.findMany({ where: { batchId }, select: { pageId: true, checksJson: true } });
    const pageIds = chooseSample(rows, batch.sampleSeed);
    if (apply) {
      await prisma.$transaction(async (tx) => {
        await tx.seoBatch.update({ where: { id: batchId }, data: { state: "sampled" } });
        await tx.seoPage.updateMany({ where: { id: { in: pageIds }, candidateRevisionId: { not: null } }, data: { state: "sampled" } });
      });
    }
    console.log(JSON.stringify({ batchId, sampleSeed: batch.sampleSeed, samplePageIds: pageIds, applied: apply }));
    return;
  }

  if (command === "approve") {
    const reviewer = args.find((arg) => arg.startsWith("--reviewer="))?.slice(11);
    const pageId = Number(args.find((arg) => arg.startsWith("--page="))?.slice(7));
    if (!reviewer || !Number.isSafeInteger(pageId) || pageId < 1) throw new Error("Pass --reviewer=<name> --page=<id>");
    if (!apply) { console.log(JSON.stringify({ dryRun: true, batchId, reviewer, pageId })); return; }
    const item = await prisma.seoBatchItem.findUniqueOrThrow({ where: { batchId_pageId: { batchId, pageId } }, include: { page: true } });
    if ((item.checksJson as { passed?: boolean }).passed !== true || item.page.candidateRevisionId !== item.targetRevisionId) throw new Error("The current candidate has not passed all quality checks");
    await prisma.seoRevision.update({ where: { id: item.targetRevisionId }, data: { reviewer, reviewedAt: new Date() } });
    console.log(JSON.stringify({ batchId, pageId, reviewer, reviewed: true }));
    return;
  }

  if (command === "release") {
    if (process.env.SEO_RELEASE_ENABLED !== "true") throw new Error("Release blocked: set SEO_RELEASE_ENABLED=true only for an explicitly approved deployment");
    const reviewer = args.find((arg) => arg.startsWith("--reviewer="))?.slice(11);
    if (!reviewer) throw new Error("Pass --reviewer=<name>");
    const items = await prisma.seoBatchItem.findMany({ where: { batchId }, include: { page: true } });
    const failures = items.filter((item) => (item.checksJson as { passed?: boolean }).passed !== true || item.page.candidateRevisionId !== item.targetRevisionId);
    if (batch.kind !== "repair" || batch.state !== "sampled" || failures.length || items.length === 0) throw new Error("Release blocked: sample first, empty batch, unsupported kind, failed checks or stale candidate");
    const recentlyPublished = await prisma.seoBatch.count({ where: { kind: batch.kind, publishedAt: { gte: new Date(Date.now() - 14 * 86400000) }, id: { not: batchId } } });
    if (recentlyPublished) throw new Error("Release blocked by the 14-day batch interval");
    if (!apply) { console.log(JSON.stringify({ dryRun: true, batchId, count: items.length, reviewer, paths: items.map((item) => item.targetPath) })); return; }
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const revision = await tx.seoRevision.findUniqueOrThrow({ where: { id: item.targetRevisionId } });
        if (item.page.state === "sampled" && (revision.reviewer !== reviewer || !revision.reviewedAt)) throw new Error(`Sample review missing or mismatched for page ${item.pageId}`);
        await tx.seoPage.update({ where: { id: item.pageId }, data: { state: "live", liveRevisionId: item.targetRevisionId, candidateRevisionId: null, publishedAt: new Date() } });
        await tx.seoOutbox.upsert({ where: { eventKey: `release:${batchId}:${item.pageId}` }, create: { eventKey: `release:${batchId}:${item.pageId}`, path: item.targetPath, action: "publish", sourceVersion: String(item.targetRevisionId) }, update: {} });
      }
      await tx.seoBatch.update({ where: { id: batchId }, data: { state: "live", approvedBy: reviewer, publishedAt: new Date() } });
    }, { isolationLevel: "Serializable", timeout: 30000 });
    console.log(JSON.stringify({ released: items.length, batchId }));
    return;
  }

  if (command === "revert") {
    if (!batch.publishedAt) throw new Error("Only a published batch can be reverted");
    const items = await prisma.seoBatchItem.findMany({ where: { batchId } });
    if (!apply) { console.log(JSON.stringify({ dryRun: true, batchId, pageIds: items.map((item) => item.pageId) })); return; }
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const page = await tx.seoPage.findUniqueOrThrow({ where: { id: item.pageId } });
        if (page.liveRevisionId !== item.targetRevisionId) throw new Error(`Page ${item.pageId} changed after release. Revert cancelled.`);
        await tx.seoPage.update({ where: { id: item.pageId }, data: { state: item.previousState, liveRevisionId: item.previousRevisionId, candidateRevisionId: item.targetRevisionId, publishedAt: item.previousRevisionId ? page.publishedAt : null } });
        await tx.seoOutbox.create({ data: { eventKey: `revert:${batchId}:${item.pageId}`, path: item.targetPath, action: "revert", sourceVersion: String(item.previousRevisionId ?? "removed") } });
      }
      await tx.seoBatch.update({ where: { id: batchId }, data: { state: "held" } });
    }, { isolationLevel: "Serializable", timeout: 30000 });
    console.log(JSON.stringify({ reverted: items.length, batchId }));
    return;
  }

  throw new Error("Commands: batch, draft, score, sample, approve, release, revert");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "SEO workflow failed");
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
