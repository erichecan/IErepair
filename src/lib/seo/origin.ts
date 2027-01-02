export function siteOrigin() {
  try {
    const url = new URL(process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "");
    const secureProduction = url.protocol === "https:";
    const loopbackCheck = url.protocol === "http:" && ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
    if ((secureProduction || loopbackCheck) && url.pathname === "/" && !url.search && !url.hash && !url.username && !url.password) {
      return url.origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function indexableOrigin() {
  return process.env.SEO_INDEXING_ENABLED === "true" ? siteOrigin() : null;
}
