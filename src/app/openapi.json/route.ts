import { siteOrigin } from "@/lib/seo/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  const server = siteOrigin() ?? "/";
  return Response.json({
    openapi: "3.1.0", info: { title: "IERepair Public Catalog API", version: "1.0.0", description: "Read-only public repair, product and store data. Prices are sourced from active offers; unknown operational facts are null or marked unverified." },
    servers: [{ url: server }],
    paths: {
      "/api/public/repairs": { get: { operationId: "searchRepairs", summary: "Search repair services and active store offers", parameters: [{ name: "serviceId", in: "query", schema: { type: "integer", minimum: 1 } }, { name: "model", in: "query", schema: { type: "string" } }, { name: "fault", in: "query", schema: { type: "string" } }, { name: "brand", in: "query", schema: { type: "string" } }, { name: "storeId", in: "query", schema: { type: "integer", minimum: 1 } }, { $ref: "#/components/parameters/Limit" }, { $ref: "#/components/parameters/After" }], responses: { "200": { description: "Repair listings with current active offers" }, "400": { description: "Invalid query" }, "429": { description: "Rate limited" }, "503": { description: "Catalog unavailable" } } } },
      "/api/public/products": { get: { operationId: "searchProducts", summary: "Search active product listings", parameters: [{ name: "sku", in: "query", schema: { type: "string" } }, { name: "category", in: "query", schema: { type: "string" } }, { name: "storeId", in: "query", schema: { type: "integer", minimum: 1 } }, { $ref: "#/components/parameters/Limit" }, { $ref: "#/components/parameters/After" }], responses: { "200": { description: "Product listings. Unverified stock and compatibility are not asserted." }, "400": { description: "Invalid query" }, "429": { description: "Rate limited" }, "503": { description: "Catalog unavailable" } } } },
      "/api/public/stores": { get: { operationId: "listStores", summary: "List active store contact and hours", parameters: [{ name: "storeId", in: "query", schema: { type: "integer", minimum: 1 } }, { name: "area", in: "query", schema: { type: "string" } }, { $ref: "#/components/parameters/Limit" }, { $ref: "#/components/parameters/After" }], responses: { "200": { description: "Active stores" }, "400": { description: "Invalid query" }, "429": { description: "Rate limited" }, "503": { description: "Catalog unavailable" } } } }
    },
    components: { parameters: { Limit: { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } }, After: { name: "after", in: "query", schema: { type: "integer", minimum: 1 }, description: "Opaque numeric ID cursor returned by the prior page" } } }
  }, { headers: { "Cache-Control": "public, max-age=300" } });
}
