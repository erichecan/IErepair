import { parsePublicPage, publicProducts } from "@/lib/public-catalog";
import { publicRateLimit } from "@/lib/public-rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = publicRateLimit(request);
  if (limited) return limited;
  const url = new URL(request.url);
  const page = parsePublicPage(url);
  if (page instanceof Response) return page;
  try { return await publicProducts(url, page); }
  catch { return Response.json({ ok: false, error: { code: "CATALOG_UNAVAILABLE", message: "Product catalog is temporarily unavailable" } }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
