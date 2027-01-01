import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
const topics: Record<string, string> = {
  "trade-in": "Trade-in valuation",
  business: "Business & school orders",
  students: "Student offers",
  aftercare: "Returns & aftercare",
  "repair-quote": "Request a repair quote",
  repairs: "Frequently Asked Questions",
};
export default async function Help({
  params,
  searchParams,
}: {
  params: Promise<{ topic: string }>;
  searchParams: Promise<{ sent?: string }>;
}) {
  const { topic } = await params;
  if (!Object.hasOwn(topics, topic)) notFound();
  const shops = await prisma.merchant.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });
  async function send(f: FormData) {
    "use server";
    const merchantId = Number(f.get("shop")),
      email = String(f.get("email")).trim(),
      message = String(f.get("message")).trim();
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 254 ||
      !message ||
      message.length > 1500
    )
      throw Error("Check your details.");
    await prisma.merchant.findFirstOrThrow({
      where: { id: merchantId, isActive: true },
      select: { id: true },
    });
    await prisma.shopEnquiry.create({
      data: { merchantId, email, message, topic },
    });
    redirect("/help/" + topic + "?sent=1");
  }
  return (
    <>
      <ShopNav />
      <main className="local-shop">
        <h1>{topics[topic]}</h1>
        {(await searchParams).sent ? (
          <p>Your enquiry has been sent to your selected shop.</p>
        ) : (
          <form action={send}>
            <p>
              {topic === "aftercare"
                ? "Include your order reference and what you need help with."
                : "Tell your shop which device or product you are interested in."}
            </p>
            <label>
              Shop
              <select required name="shop">
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Email
              <input required name="email" type="email" maxLength={254} />
            </label>
            <label>
              Details
              <textarea name="message" required maxLength={1500} />
            </label>
            <button>Send to shop</button>
          </form>
        )}
      </main>
      <ShopFooter />
    </>
  );
}
