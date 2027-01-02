import { escapeXml, sections, xmlResponse } from "@/lib/seo/discovery";
import { indexableOrigin } from "@/lib/seo/origin";

export const dynamic = "force-dynamic";

export function GET() {
  const origin = indexableOrigin();
  if (!origin) return new Response(null, { status: 404 });
  const entries = sections.map((section) => `<sitemap><loc>${escapeXml(origin + "/sitemaps/" + section + ".xml")}</loc></sitemap>`);
  return xmlResponse('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + entries.join("") + "</sitemapindex>");
}
