import { siteOrigin } from "@/lib/seo/origin";

export async function GET() {
  const origin = siteOrigin() ?? "";
  return Response.json({ name: "IERepair Catalog MCP", description: "Read-only access to public repair prices, product listings, and store information.", version: "1.0.0", transport: { type: "streamable-http", url: `${origin}/mcp` }, tools: ["search_repairs", "search_products", "list_stores"], authentication: { required: false }, documentation: `${origin}/openapi.json` }, { headers: { "Cache-Control": "public, max-age=300" } });
}
