import type { MetadataRoute } from "next";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  const origin = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/order",
        "/cart",
        "/account/",
        "/admin/",
        "/merchant/",
        "/review/",
        "/repair/request",
        "/api/merchant/",
        "/api/admin/",
      ],
    },
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}
