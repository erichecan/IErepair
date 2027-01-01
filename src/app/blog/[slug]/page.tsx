import { notFound } from "next/navigation";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Link from "next/link";
import { settings } from "@/lib/retail-settings";
export const dynamic = "force-dynamic";
export default async function Post({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    p = (await settings()).posts.find((p) => p.slug === slug);
  if (!p) notFound();
  return (
    <>
      <ShopNav />
      <main className="local-shop">
        <Link href="/blog">All guides</Link>
        <h1>{p.title}</h1>
        {p.body.split("\n").map((l, i) => (
          <p key={i}>{l}</p>
        ))}
        {p.sku && (
          <Link href={"/accessories/" + p.sku}>Shop this product →</Link>
        )}
      </main>
      <ShopFooter />
    </>
  );
}
