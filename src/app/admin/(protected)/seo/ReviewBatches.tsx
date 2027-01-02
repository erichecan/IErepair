"use client";

import { useEffect, useState } from "react";

type Revision = { id: number; version: number; blocksJson: unknown; faqJson: unknown; metricsJson: unknown; checksJson: unknown; reviewer: string | null; reviewedAt: string | null };
type BatchItem = { pageId: number; checksJson: unknown; page: { path: string; state: string; revisions: Revision[] } };
type Batch = { id: number; kind: string; state: string; items: BatchItem[] };
type BatchSummary = { id: number; kind: string; state: string; createdAt: string; _count: { items: number } };
type Draft = { answer: string; blocks: Array<{ heading: string; body: string; factIds: string[] }>; faq: Array<{ question: string; answer: string; factIds: string[] }> };

export default function ReviewBatches() {
  const [batchId, setBatchId] = useState("");
  const [batch, setBatch] = useState<Batch | null>(null);
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [limit, setLimit] = useState(50);
  const [releaseEnabled, setReleaseEnabled] = useState(false);
  const [notice, setNotice] = useState("");

  async function refreshBatches() {
    const response = await fetch("/api/admin/seo/batches");
    const data = await response.json().catch(() => ({ error: `Request failed (${response.status})` }));
    if (!response.ok) { setNotice(data.error || "Could not load batch list"); return; }
    if (response.ok) { setBatches(data.batches); setReleaseEnabled(data.releaseEnabled === true); }
  }
  useEffect(() => { void refreshBatches(); }, []);

  async function loadBatch(id = batchId) {
    if (!id) return;
    const response = await fetch(`/api/admin/seo/batches/${encodeURIComponent(id)}`);
    const data = await response.json().catch(() => ({ error: `Request failed (${response.status})` }));
    if (!response.ok) { setNotice(data.error || "Could not load batch"); return; }
    const loaded = data.batch as Batch;
    setReleaseEnabled(data.releaseEnabled === true);
    setBatch(loaded);
    setBatchId(String(loaded.id));
    setDrafts(Object.fromEntries(loaded.items.map((item) => {
      const metrics = item.page.revisions[0]?.metricsJson as { answer?: string } | undefined;
      return [item.pageId, { answer: metrics?.answer ?? "", blocks: item.page.revisions[0]?.blocksJson as Draft["blocks"] ?? [], faq: item.page.revisions[0]?.faqJson as Draft["faq"] ?? [] }];
    })));
    setNotice("");
  }
  async function createBatch() {
    setNotice("Creating and scoring repair drafts…");
    const response = await fetch("/api/admin/seo/batches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ limit }) });
    const data = await response.json().catch(() => ({ error: `Request failed (${response.status})` }));
    if (!response.ok) { setNotice(data.error || "Batch creation failed"); return; }
    setReleaseEnabled(data.releaseEnabled === true);
    setNotice(`Batch ${data.batchId}: ${data.created} drafts created. Drafts that fail quality checks remain held.`);
    await refreshBatches();
    await loadBatch(String(data.batchId));
  }
  async function action(name: "sample" | "release" | "revert") {
    if (!batch) return;
    const response = await fetch(`/api/admin/seo/batches/${batch.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: name }) });
    const data = await response.json().catch(() => ({ error: `Request failed (${response.status})` }));
    setNotice(response.ok ? `${name}: ${JSON.stringify(data)}` : data.error || `${name} failed`);
    if (response.ok) { await refreshBatches(); await loadBatch(String(batch.id)); }
  }
  async function saveDraft(item: BatchItem) {
    const response = await fetch(`/api/admin/seo/batches/${batch?.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "edit", pageId: item.pageId, draft: drafts[item.pageId] }) });
    const data = await response.json().catch(() => ({ error: `Request failed (${response.status})` }));
    setNotice(response.ok ? `Page ${item.pageId} saved and rescored: ${data.metrics?.passed ? "passed" : "held"}` : data.error || "Save failed");
    if (response.ok) await loadBatch();
  }
  async function review(item: BatchItem, decision: "approve" | "reject") {
    const response = await fetch(`/api/admin/seo/batches/${batch?.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "review", pageId: item.pageId, decision }) });
    const data = await response.json().catch(() => ({ error: `Request failed (${response.status})` }));
    setNotice(response.ok ? `Page ${item.pageId}: ${data.decision} by ${data.reviewer}` : data.error || "Review failed");
    if (response.ok) await loadBatch();
  }
  function updateDraft(pageId: number, update: (draft: Draft) => Draft) {
    const current = drafts[pageId];
    if (current) setDrafts({ ...drafts, [pageId]: update(current) });
  }

  return <section style={{ marginTop: 24, padding: 20, background: "white", border: "1px solid #dce5eb", borderRadius: 12 }}>
    <h2>Repair batch review</h2>
    <p>SEO release switch: <strong>{releaseEnabled ? "open" : "closed"}</strong>. Creating and editing drafts never publishes pages.</p>
    <button type="button" onClick={() => void refreshBatches()}>Refresh batches</button>{" "}
    <label>Draft count <input type="number" min={1} max={100} value={limit} onChange={(event) => setLimit(Number(event.target.value))} /></label>{" "}
    <button type="button" onClick={() => void createBatch()}>Create repair batch</button>
    <ul>{batches.map((entry) => <li key={entry.id}><button type="button" onClick={() => void loadBatch(String(entry.id))}>Open batch {entry.id}</button> {entry.state} · {entry._count.items} pages · {new Date(entry.createdAt).toLocaleString()}</li>)}</ul>
    <label>Batch ID <input value={batchId} onChange={(event) => setBatchId(event.target.value)} inputMode="numeric" /></label>{" "}
    <button type="button" onClick={() => void loadBatch()}>Load batch</button>
    {batch && <p>Batch {batch.id} · {batch.state} · {batch.items.length} pages{" "}
      <button type="button" onClick={() => void action("sample")}>Sample passing pages (10%)</button>{" "}
      <button type="button" onClick={() => void action("release")} disabled={!releaseEnabled || batch.state !== "sampled"}>Release batch</button>{" "}
      <button type="button" onClick={() => void action("revert")} disabled={batch.state !== "live"}>Revert batch</button>
    </p>}
    {notice && <p role="status">{notice}</p>}
    {batch?.items.map((item) => {
      const draft = drafts[item.pageId];
      const metrics = item.checksJson as { passed?: boolean; wordCount?: number; uniqueRatio?: number };
      return <article key={item.pageId} style={{ borderTop: "1px solid #dce5eb", padding: "18px 0" }}>
        <h3><a href={item.page.path} target="_blank" rel="noreferrer">{item.page.path} ↗</a></h3>
        <p>{item.page.state} · {metrics.wordCount ?? 0} words · {Math.round((metrics.uniqueRatio ?? 0) * 100)}% unique · {metrics.passed ? "checks pass" : "held by quality gate"}</p>
        {!metrics.passed && <p role="note">Manual editing required. This draft cannot be sampled or released until every quality check passes.</p>}
        {draft && <>
          <label style={{ display: "block" }}>Answer<textarea rows={4} value={draft.answer} onChange={(event) => updateDraft(item.pageId, (value) => ({ ...value, answer: event.target.value }))} /></label>
          {draft.blocks.map((block, index) => <label key={index} style={{ display: "block" }}>{block.heading}<textarea rows={4} value={block.body} onChange={(event) => updateDraft(item.pageId, (value) => ({ ...value, blocks: value.blocks.map((entry, entryIndex) => entryIndex === index ? { ...entry, body: event.target.value } : entry) }))} /></label>)}
          {draft.faq.map((entry, index) => <label key={index} style={{ display: "block" }}>{entry.question}<textarea rows={2} value={entry.answer} onChange={(event) => updateDraft(item.pageId, (value) => ({ ...value, faq: value.faq.map((faq, faqIndex) => faqIndex === index ? { ...faq, answer: event.target.value } : faq) }))} /></label>)}
          <button type="button" onClick={() => void saveDraft(item)}>Save and rescore</button>{" "}
          <button type="button" onClick={() => void review(item, "approve")} disabled={!metrics.passed || item.page.state !== "sampled"}>Approve sampled page</button>{" "}
          <button type="button" onClick={() => void review(item, "reject")} disabled={item.page.state !== "sampled"}>Reject sampled page</button>
        </>}
      </article>;
    })}
  </section>;
}
