import { createHash } from "node:crypto";
import { prisma } from "../../src/lib/prisma";
import { repairPath } from "../../src/lib/seo/registry";
import { scoreRepairDraft, type RepairDraft } from "../../src/lib/seo/quality";

export async function createRepairDrafts(batchId: number, limit: number, selectedServiceIds?: number[]) {
  const batch = await prisma.seoBatch.findUniqueOrThrow({ where: { id: batchId } });
  if (batch.kind !== "repair" || batch.state !== "draft") throw new Error("Draft requires a repair batch in draft state");
  const services = await prisma.repairService.findMany({
    where: { ...(selectedServiceIds?.length ? { id: { in: selectedServiceIds } } : {}), isActive: true, deviceModel: { isActive: true }, merchantServices: { some: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } } } },
    select: { id: true, updatedAt: true, deviceModel: { select: { id: true, name: true, brand: { select: { name: true, slug: true } } } }, repairType: { select: { nameEn: true } }, merchantServices: { where: { isActive: true, price: { gt: 0 }, merchant: { isActive: true } }, select: { id: true, price: true, updatedAt: true, merchant: { select: { id: true, name: true, address: true } } }, orderBy: { merchantId: "asc" } } },
    orderBy: { id: "asc" }, take: selectedServiceIds?.length ?? limit,
  });

  for (const service of services) {
    const sourceId = String(service.id);
    const path = repairPath(service.deviceModel.brand.slug, service.deviceModel.name, service.repairType.nameEn, service.deviceModel.id, service.id);
    const page = await prisma.seoPage.upsert({ where: { kind_sourceId: { kind: "repair", sourceId } }, create: { kind: "repair", sourceId, path }, update: {} });
    const offers = service.merchantServices.map((offer) => ({ id: offer.id, name: offer.merchant.name, address: offer.merchant.address, price: Number(offer.price), updatedAt: offer.updatedAt }));
    const priceRange = [Math.min(...offers.map((offer) => offer.price)), Math.max(...offers.map((offer) => offer.price))];
    const draft: RepairDraft = {
      answer: `${service.deviceModel.brand.name} ${service.deviceModel.name} ${service.repairType.nameEn} is listed at ${offers.map((offer) => `${offer.name} for EUR ${offer.price.toFixed(2)}`).join(", ")}. Contact the selected Dublin shop to confirm the final quote, repair time and warranty before booking.`,
      blocks: [
        { heading: "Listed shop prices", body: offers.map((offer) => `${offer.name}, ${offer.address ?? "Dublin"}, lists this repair at EUR ${offer.price.toFixed(2)}. The shop confirms the final quote before work begins.`).join(" "), factIds: offers.map((offer) => `offer:${offer.id}:price`) },
        { heading: "Choose a repair", body: `This page covers ${service.deviceModel.brand.name} ${service.deviceModel.name} and the ${service.repairType.nameEn} service. Use the booking link for the shop whose listed price you want to confirm.`, factIds: [`service:${service.id}`, `model:${service.deviceModel.id}`] },
        { heading: "Confirm service details", body: `Ask the selected shop to confirm the repair time, parts and warranty terms for ${service.deviceModel.name} ${service.repairType.nameEn} before approving the work.`, factIds: [`service:${service.id}`] },
      ],
      faq: [
        { question: `How much is ${service.repairType.nameEn} for ${service.deviceModel.name}?`, answer: `Listed shop prices range from EUR ${priceRange[0].toFixed(2)} to EUR ${priceRange[1].toFixed(2)}. Confirm the final quote with your selected shop.`, factIds: offers.map((offer) => `offer:${offer.id}:price`) },
        { question: "How long does the repair take?", answer: "Ask the selected shop to confirm the repair time before booking.", factIds: [`service:${service.id}`] },
        { question: "What warranty is included?", answer: "Ask the selected shop to confirm the warranty terms for this repair.", factIds: [`service:${service.id}`] },
        { question: "Do I need an appointment?", answer: "Start an in-store booking online and select the shop that lists your repair.", factIds: [`service:${service.id}`] },
      ],
    };
    const serviceFacts = [`service:${service.id}`, `model:${service.deviceModel.id}`, ...offers.flatMap((offer) => [`offer:${offer.id}:price`, `store:${offer.id}:name`])];
    const suppliedValues = [service.deviceModel.brand.name, service.deviceModel.name, service.repairType.nameEn, ...offers.flatMap((offer) => [offer.address ?? "", offer.price.toFixed(2), `EUR ${offer.price.toFixed(2)}`])];
    const peers = await prisma.seoRevision.findMany({ where: { page: { kind: "repair", id: { not: page.id } } }, select: { blocksJson: true, faqJson: true }, take: 100 });
    const peerText = peers.map((peer) => JSON.stringify([peer.blocksJson, peer.faqJson]));
    const metrics = scoreRepairDraft({ draft, peers: peerText, peerFacts: [], suppliedValues, serviceFacts });
    const version = (await prisma.seoRevision.aggregate({ where: { pageId: page.id }, _max: { version: true } }))._max.version ?? 0;
    const factsHash = createHash("sha256").update(JSON.stringify({ service, offers })).digest("hex");
    const revision = await prisma.seoRevision.create({ data: { pageId: page.id, version: version + 1, factsHash, templateVersion: "repair-v1", promptVersion: "rule-draft-v1", blocksJson: draft.blocks, faqJson: draft.faq, metricsJson: { ...metrics, answer: draft.answer }, checksJson: metrics } });
    await prisma.seoPage.update({ where: { id: page.id }, data: { state: metrics.passed ? "checked" : "held", candidateRevisionId: revision.id } });
    await prisma.seoBatchItem.upsert({ where: { batchId_pageId: { batchId, pageId: page.id } }, create: { batchId, pageId: page.id, previousRevisionId: page.liveRevisionId, targetRevisionId: revision.id, previousState: page.state, targetPath: page.path, checksJson: metrics }, update: { targetRevisionId: revision.id, checksJson: metrics } });
  }
  return services.length;
}
