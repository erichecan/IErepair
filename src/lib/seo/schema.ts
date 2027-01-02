import { siteOrigin } from "./origin";

type SchemaNode = Record<string, unknown>;

export function jsonLd(...nodes: SchemaNode[]) {
  return { __html: JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c") };
}

function absolute(path: string) {
  const origin = siteOrigin();
  return origin ? new URL(path, origin).href : undefined;
}

export function storeSchema(store: { id: number; name: string; address: string | null; phone: string | null; images: string[] }) {
  const url = absolute(`/stores/${store.id}`);
  return {
    "@type": "ElectronicsStore",
    "@id": url ? url + "#store" : undefined,
    url,
    name: store.name,
    address: store.address || undefined,
    telephone: store.phone || undefined,
    image: store.images.length ? store.images : undefined,
  };
}

export function offerSchema(offer: { cents: number; shop: string; shopId: number }) {
  const url = absolute(`/stores/${offer.shopId}`);
  return {
    "@type": "Offer",
    price: (offer.cents / 100).toFixed(2),
    priceCurrency: "EUR",
    seller: { "@type": "ElectronicsStore", "@id": url ? url + "#store" : undefined, name: offer.shop },
  };
}

export function productSchema(product: { name: string; sku: string; images: string[]; description: string | null }, offers: Parameters<typeof offerSchema>[0][]) {
  return {
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    image: product.images.length ? product.images : undefined,
    description: product.description || undefined,
    offers: offers.map(offerSchema),
  };
}

export function serviceSchema(name: string, offer: Parameters<typeof offerSchema>[0]) {
  return { "@type": "Service", name, provider: offerSchema(offer).seller, offers: offerSchema(offer) };
}

export function breadcrumbSchema(links: { name: string; path: string }[]) {
  const items = links.map(({ name, path }, index) => ({
    "@type": "ListItem", position: index + 1, name, item: absolute(path),
  }));
  return items.every((item) => item.item) ? [{ "@type": "BreadcrumbList", itemListElement: items }] : [];
}

export function faqSchema(questions: { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
