"use server";
import { redirect } from "next/navigation";
import { startPayment } from "@/lib/shop-payment";
export async function pay(form: FormData) {
  const url = await startPayment(String(form.get("ref")));
  redirect(url);
}
