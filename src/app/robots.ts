import type { MetadataRoute } from "next";
import { indexableOrigin } from "@/lib/seo/origin";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const origin = indexableOrigin();
  if (!origin) return { rules: { userAgent: "*", disallow: "/" } };

  const disallow = [
    "/order", "/cart", "/checkout", "/account", "/admin", "/merchant",
    "/review/", "/repair/request", "/api/agent/", "/api/merchant/", "/api/admin/",
    "/api/public/bookings", "/api/public/orders", "/api/public/checkout",
  ];

  return {
    rules: [
      { userAgent: ["*", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"], disallow },
      {
        userAgent: ["GPTBot", "ClaudeBot", "Google-Extended"],
        disallow: process.env.SEO_ALLOW_AI_TRAINING === "true" ? disallow : "/",
      },
    ],
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}
