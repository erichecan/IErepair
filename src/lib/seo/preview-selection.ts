import { createHash } from "node:crypto";

export type PreviewCandidate = { id: number; brand: string; model: string; fault: string };

export function selectRepairPreview<T extends PreviewCandidate>(candidates: T[], limit = 50) {
  const ranked = candidates.map((candidate) => ({ candidate, hash: createHash("sha256").update(`ierepair-r03-v1:${candidate.id}`).digest("hex"), faultKey: candidate.fault.toLowerCase() }));
  const selected: typeof ranked = [];
  const brandCounts = new Map<string, number>();
  const faultCounts = new Map<string, number>();
  while (selected.length < Math.min(limit, ranked.length)) {
    const remaining = ranked.filter((row) => !selected.some((picked) => picked.candidate.id === row.candidate.id));
    remaining.sort((a, b) => ((brandCounts.get(a.candidate.brand) ?? 0) + (faultCounts.get(a.faultKey) ?? 0)) - ((brandCounts.get(b.candidate.brand) ?? 0) + (faultCounts.get(b.faultKey) ?? 0)) || a.hash.localeCompare(b.hash));
    const next = remaining[0];
    if (!next) break;
    selected.push(next);
    brandCounts.set(next.candidate.brand, (brandCounts.get(next.candidate.brand) ?? 0) + 1);
    faultCounts.set(next.faultKey, (faultCounts.get(next.faultKey) ?? 0) + 1);
  }
  return selected.map((row) => row.candidate);
}
