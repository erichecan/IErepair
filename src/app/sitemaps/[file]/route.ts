import { discoveryEntries, escapeXml, sections, xmlResponse } from "@/lib/seo/discovery";
import { indexableOrigin } from "@/lib/seo/origin";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const section = sections.find((candidate) => candidate + ".xml" === file);
  const origin = indexableOrigin();
  if (!origin || !section) return new Response(null, { status: 404 });
  const entries = await discoveryEntries(section);
  const urls = entries.map(({ path, updatedAt }) => {
    const loc = escapeXml(new URL(path, origin).href);
    const lastmod = updatedAt ? `<lastmod>${updatedAt.toISOString()}</lastmod>` : "";
    return `<url><loc>${loc}</loc>${lastmod}</url>`;
  });
  return xmlResponse('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join("") + "</urlset>");
}
