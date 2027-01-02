import { siteOrigin } from "@/lib/seo/origin";

export async function GET() {
  const origin = siteOrigin() ?? "";
  return Response.json({ name: "IERepair Public Catalog", version: "1.0.0", readOnly: true, openapi: `${origin}/openapi.json`, endpoints: [`${origin}/api/public/repairs`, `${origin}/api/public/products`, `${origin}/api/public/stores`], mcp: `${origin}/mcp` }, { headers: { "Cache-Control": "public, max-age=300" } });
}
