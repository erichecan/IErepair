import { parsePublicPage, publicProducts, publicRepairs, publicStores } from "@/lib/public-catalog";
import { publicRateLimit } from "@/lib/public-rate-limit";
import { siteOrigin } from "@/lib/seo/origin";

export const dynamic = "force-dynamic";
const tools = [
  { name: "search_repairs", description: "Search current repair prices by service ID, model, fault, brand, or store.", inputSchema: { type: "object", properties: { serviceId: { type: "integer", minimum: 1 }, model: { type: "string" }, fault: { type: "string" }, brand: { type: "string" }, storeId: { type: "integer", minimum: 1 }, limit: { type: "integer", minimum: 1, maximum: 100 } }, additionalProperties: false } },
  { name: "search_products", description: "Search active products by SKU, category, or store.", inputSchema: { type: "object", properties: { sku: { type: "string" }, category: { type: "string" }, storeId: { type: "integer", minimum: 1 }, limit: { type: "integer", minimum: 1, maximum: 100 } }, additionalProperties: false } },
  { name: "list_stores", description: "List active store contact details and published opening hours.", inputSchema: { type: "object", properties: { area: { type: "string" }, storeId: { type: "integer", minimum: 1 }, limit: { type: "integer", minimum: 1, maximum: 100 } }, additionalProperties: false } },
];

function rpc(id: unknown, result: unknown) { return Response.json({ jsonrpc: "2.0", id, result }, { headers: { "Cache-Control": "no-store", "MCP-Protocol-Version": "2025-03-26" } }); }
function rpcError(id: unknown, code: number, message: string) { return Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status: 400, headers: { "Cache-Control": "no-store" } }); }

export async function POST(request: Request) {
  const limited = publicRateLimit(request);
  if (limited) return limited;
  const expectedOrigin = siteOrigin();
  const suppliedOrigin = request.headers.get("origin");
  if (suppliedOrigin && expectedOrigin && suppliedOrigin !== expectedOrigin) return new Response(null, { status: 403 });
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > 16_384) return new Response("Request too large", { status: 413 });
  let body: any;
  try { body = JSON.parse(raw); } catch { return rpcError(null, -32700, "Invalid JSON"); }
  const id = body?.id ?? null;
  const method = body?.method;
  if (typeof method !== "string") return rpcError(id, -32600, "Invalid request");
  if (method.startsWith("notifications/")) return new Response(null, { status: 202 });
  if (method === "initialize") return rpc(id, { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "ierepair-public-catalog", version: "1.0.0" } });
  if (method === "ping") return rpc(id, {});
  if (method === "tools/list") return rpc(id, { tools });
  if (method !== "tools/call") return rpcError(id, -32601, "Method not found");
  const name = body?.params?.name;
  const args = body?.params?.arguments ?? {};
  const endpoints: Record<string, string> = { search_repairs: "/api/public/repairs", search_products: "/api/public/products", list_stores: "/api/public/stores" };
  const endpoint = endpoints[name];
  if (!endpoint || !args || typeof args !== "object" || Array.isArray(args)) return rpcError(id, -32602, "Unknown tool or invalid arguments");
  const allowed = new Set(name === "search_repairs" ? ["serviceId", "model", "fault", "brand", "storeId", "limit"] : name === "search_products" ? ["sku", "category", "storeId", "limit"] : ["area", "storeId", "limit"]);
  if (Object.keys(args).some((key) => !allowed.has(key))) return rpcError(id, -32602, "Unknown argument");
  const url = new URL(endpoint, "https://local.invalid");
  for (const [key, value] of Object.entries(args)) if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  const page = parsePublicPage(url);
  if (page instanceof Response) return rpcError(id, -32602, "Invalid arguments");
  try {
    const response = name === "search_repairs" ? await publicRepairs(url, page) : name === "search_products" ? await publicProducts(url, page) : await publicStores(url, page);
    if (!response.ok) return rpcError(id, -32000, "Public catalog query failed");
    const data = await response.json();
    return rpc(id, { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data, isError: false });
  } catch { return rpcError(id, -32000, "Public catalog is temporarily unavailable"); }
}
