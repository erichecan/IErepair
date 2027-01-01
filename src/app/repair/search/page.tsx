import { Suspense } from "react";
import RepairSiteHeader from "@/components/repair-site-header";
import RepairSiteFooter from "@/components/repair-site-footer";
import SearchResults from "./search-results";

export const dynamic = "force-dynamic";

export default function RepairSearchPage() {
  return (
    <>
      <RepairSiteHeader />
      <Suspense fallback={<main className="local-shop">Loading repair results…</main>}>
        <SearchResults />
      </Suspense>
      <RepairSiteFooter />
    </>
  );
}
