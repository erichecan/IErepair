import ShopNav from "@/components/shop-nav";
import ShopFooter from "@/components/shop-footer";
import Link from "next/link";
import { notFound } from "next/navigation";
import { settings } from "@/lib/retail-settings";
import { money } from "@/lib/shop";
export default async function Info({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    s = await settings(),
    approved = s.policiesApproved;
  const copy: Record<string, [string, string]> = {
    delivery: [
      "Delivery & collection",
      approved
        ? `Tracked standard delivery costs ${money(s.standard)}, free from ${money(s.freeAt)}. Express costs ${money(s.express)}. Shop collection is free. Wait for ready status before travelling.`
        : "Select your shop to see collection availability. Delivery options appear at checkout when enabled.",
    ],
    returns: [
      "Returns & refunds",
      approved
        ? `Our voluntary return window is ${s.returnsDays} days. Contact your fulfilling shop with your order reference. Statutory rights also apply.`
        : "Contact your fulfilling shop with your order reference and the reason for your return.",
    ],
    warranty: [
      "Warranty",
      approved
        ? `Eligible devices carry up to ${s.warrantyMonths} months of commercial cover. Repairs carry ${s.repairMonths} months. Ask the shop to confirm cover for the exact item before purchase.`
        : "Your shop can confirm cover for a specific device or repair before you order.",
    ],
    students: [
      "Student offers",
      approved
        ? `Present eligible student ID in store. Phone saving ${money(s.studentPhone)}, repairs ${money(s.studentRepair)}, accessories ${s.studentPercent}% off. One promotion per purchase.`
        : "Ask the shop to confirm student eligibility and current in-store offers.",
    ],
    club: [
      "Christmas Club",
      s.clubActive
        ? "Ask your shop about reserving a device with an in-store deposit. The shop confirms price and collection deadline before taking payment."
        : "Christmas Club is currently closed.",
    ],
    offers: [
      "Combining offers",
      "Choose one promotional benefit per order. Trade-in valuations are agreed separately. Ask your collection shop about student eligibility before paying.",
    ],
    privacy: [
      "Privacy",
      "Your selected shop uses the contact details you provide to process orders, arrange collection and respond to enquiries. Contact the shop about access or correction.",
    ],
    terms: [
      "Order terms",
      "Check the selected shop, item, quantity, price and collection or delivery method before submitting. The order reference identifies your request. The shop handles handover and aftercare.",
    ],
    about: [
      "About Fonfix",
      "Fonfix is a local device repair team helping customers get phones, tablets, laptops and wearables back in working order. Choose a repair centre or request a collection service to get started.",
    ],
    imei: [
      "IMEI & data back-up",
      "You can find your phone’s IMEI in Settings or by entering *#06# in the dialler. Back up your photos and important files before handing your device in for repair.",
    ],
    sustainability: [
      "Sustainability",
      "Repairing a device can extend its useful life and reduce electronic waste. Our repair team can assess your device and explain the available repair options.",
    ],
  };
  if (!Object.hasOwn(copy, slug)) notFound();
  return (
    <>
      <ShopNav />
      <main className="local-shop">
        <h1>{copy[slug][0]}</h1>
        <p>{copy[slug][1]}</p>
        <Link href="/help/aftercare">Contact a shop →</Link>
      </main>
      <ShopFooter />
    </>
  );
}
