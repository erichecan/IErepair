import FonfixHomePage from "@/components/fonfix-home-page";
export const dynamic = "force-dynamic";
export async function generateMetadata() { return { title: "Fonfix | Phone and device repairs in Ireland", description: "Book a phone, tablet, laptop, wearable or e-scooter repair with Fonfix." }; }
export default function RepairBookHomePage() { return <FonfixHomePage />; }
