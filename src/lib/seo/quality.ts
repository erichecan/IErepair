export type RepairDraft = {
  answer: string;
  blocks: Array<{ heading: string; body: string; factIds: string[] }>;
  faq: Array<{ question: string; answer: string; factIds: string[] }>;
};

const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const words = (value: string) => value.match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/gi) ?? [];

export function uniqueFiveWordRatio(current: string, peers: string[]) {
  const fragments = (value: string) => {
    const tokens = words(normalized(value));
    return new Set(tokens.slice(0, -4).map((_, index) => tokens.slice(index, index + 5).join(" ")));
  };
  const own = fragments(current);
  if (!own.size) return 0;
  const peerFragments = new Set(peers.flatMap((peer) => [...fragments(peer)]));
  return [...own].filter((fragment) => !peerFragments.has(fragment)).length / own.size;
}

export function factOverlapRatio(left: string[], right: string[]) {
  const a = new Set(left);
  const b = new Set(right);
  const union = new Set([...a, ...b]);
  if (!union.size) return 1;
  return [...a].filter((fact) => b.has(fact)).length / union.size;
}

export function scoreRepairDraft(input: {
  draft: RepairDraft;
  peers: string[];
  peerFacts: string[][];
  suppliedValues: string[];
  serviceFacts: string[];
}) {
  const body = [input.draft.answer, ...input.draft.blocks.map((block) => block.body), ...input.draft.faq.map((item) => item.answer)].join(" ");
  const normalizedBody = normalized(body);
  const allowedNumbers = new Set(
    input.suppliedValues.flatMap((value) =>
      [...value.matchAll(/\b\d+(?:[.,]\d+)?\b/g)].map((match) => match[0].replace(",", ".")),
    ),
  );
  const unsupportedNumbers = [...body.matchAll(/(?:€\s*)?\b\d+(?:[.,]\d+)?\b/g)].map((match) => match[0].replace(/^€\s*/, "").replace(",", ".")).filter((value) => !allowedNumbers.has(value));
  const factIds = new Set([
    ...input.draft.blocks.flatMap((block) => block.factIds),
    ...input.draft.faq.flatMap((item) => item.factIds),
  ]);
  const uniqueRatio = uniqueFiveWordRatio(body, input.peers);
  const fieldOverlaps = input.peerFacts.map((peer) => factOverlapRatio(input.serviceFacts, peer));
  const wordCount = words(body).length;
  const faqCount = input.draft.faq.length;
  const checks = {
    selfContainedAnswer: words(input.draft.answer).length >= 20,
    minimumWords: wordCount >= 350,
    uniqueContent: uniqueRatio >= 0.35,
    minimumUniqueBlocks: input.draft.blocks.length >= 3,
    minimumFaq: faqCount >= 4 && faqCount <= 6,
    allFactsExist: [...factIds].every((factId) => input.serviceFacts.includes(factId)),
    noUnsupportedNumbers: unsupportedNumbers.length === 0,
    noHighFieldOverlap: fieldOverlaps.every((ratio) => ratio <= 0.8),
  };
  return {
    passed: Object.values(checks).every(Boolean), checks, wordCount, uniqueRatio,
    maxFactOverlap: fieldOverlaps.length ? Math.max(...fieldOverlaps) : 0,
    unsupportedNumbers,
    repeatedPhrases: normalizedBody.length === 0,
  };
}
