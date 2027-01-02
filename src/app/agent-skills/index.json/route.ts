import { siteOrigin } from "@/lib/seo/origin";

export async function GET() {
  const origin = siteOrigin() ?? "";
  return Response.json({ version: "1.0.0", skills: [{ id: "ierepair-repair-lookup", name: "Find repair prices", description: "Search current public repair offers by phone model, fault, and store.", endpoint: `${origin}/api/public/repairs`, mcpTool: "search_repairs" }, { id: "ierepair-product-lookup", name: "Find products", description: "Search publicly listed products by SKU or category.", endpoint: `${origin}/api/public/products`, mcpTool: "search_products" }, { id: "ierepair-store-lookup", name: "Find stores", description: "Read active store addresses, phone numbers, and published opening hours.", endpoint: `${origin}/api/public/stores`, mcpTool: "list_stores" }], openapi: `${origin}/openapi.json` }, { headers: { "Cache-Control": "public, max-age=300" } });
}
