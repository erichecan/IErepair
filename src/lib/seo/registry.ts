import { prisma } from "@/lib/prisma";
import type { SeoKind } from "@/generated/prisma/client";
export { legacyRepairSlug, productPath, repairPath, slugSegment } from "./paths";

export async function registerCandidate(input: {
  kind: SeoKind;
  sourceId: string;
  path: string;
  aliases?: Array<{ oldPath: string; legacyMerchantId?: number }>;
}) {
  return prisma.$transaction(async (tx) => {
    const { kind, sourceId, path } = input;
    const page = await tx.seoPage.upsert({
      where: { kind_sourceId: { kind, sourceId } },
      create: { kind, sourceId, path },
      update: {},
    });
    if (await tx.seoAlias.findUnique({ where: { oldPath: page.path } })) {
      throw new Error(`Canonical path already used as an alias: ${page.path}`);
    }
    for (const alias of input.aliases ?? []) {
      if (await tx.seoPage.findUnique({ where: { path: alias.oldPath } })) {
        throw new Error(`Alias already used as a canonical path: ${alias.oldPath}`);
      }
      const saved = await tx.seoAlias.upsert({
        where: { oldPath: alias.oldPath },
        create: { ...alias, pageId: page.id },
        update: {},
      });
      if (saved.pageId !== page.id) throw new Error(`Alias belongs to another page: ${alias.oldPath}`);
    }
    return page;
  }, { isolationLevel: "Serializable" });
}
