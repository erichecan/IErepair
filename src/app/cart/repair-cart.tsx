"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Hour = { dayOfWeek: number; isClosed: boolean; openTime: string | null; closeTime: string | null };
type Offer = { storeId: number; store: string; address: string | null; price: number; hours: Hour[] };
export type RepairCartItem = { repairServiceId: number; model: string; brand: string; repair: string; duration: number; offers: Offer[] };
type Mode = "nationwide_collection" | "dublin_same_day" | "in_store";

function slotsFor(offer: Offer | undefined, date: string) {
  if (!offer || !date) return [];
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  const hours = offer.hours.find((item) => item.dayOfWeek === day);
  if (!hours || hours.isClosed || !hours.openTime || !hours.closeTime) return [];
  const [startHour, startMinute] = hours.openTime.split(":").map(Number);
  const [endHour, endMinute] = hours.closeTime.split(":").map(Number);
  const result: string[] = [];
  for (let minutes = startHour * 60 + startMinute; minutes < endHour * 60 + endMinute; minutes += 30) result.push(`${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`);
  return result;
}

const modes: { id: Mode; title: string; description: string; icon: string }[] = [
  { id: "nationwide_collection", title: "Nationwide Collection or Drop Off Service", description: "Arrange a repair from anywhere in Ireland.", icon: "↗" },
  { id: "dublin_same_day", title: "Dublin City Same-Day Collection", description: "Request a same-day Dublin collection.", icon: "◷" },
  { id: "in_store", title: "In-store appointment booking", description: "Choose a repair centre and appointment.", icon: "⌖" },
];

export default function RepairCart({ item }: { item: RepairCartItem }) {
  const [mode, setMode] = useState<Mode>("nationwide_collection");
  const [storeId, setStoreId] = useState(item.offers[0]?.storeId ?? 0);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [stage, setStage] = useState<"cart" | "checkout" | "success">("cart");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const offer = item.offers.find((entry) => entry.storeId === storeId);
  const price = mode === "in_store" && offer ? offer.price : item.offers.length ? Math.min(...item.offers.map((entry) => entry.price)) : 0;
  const slots = useMemo(() => slotsFor(offer, date), [offer, date]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  async function submit() {
    setError(""); setBusy(true);
    try {
      const response = await fetch("/api/public/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceMode: mode, merchantId: mode === "in_store" ? storeId : undefined, repairServiceId: item.repairServiceId, appointmentTime: new Date(`${date}T${mode === "in_store" ? time : "12:00"}:00`).toISOString(), collectionAddress: mode === "in_store" ? undefined : address, faultDescription: description, termsAccepted: accepted, userName: name.trim(), userPhone: phone.trim(), userEmail: email.trim() || undefined }) });
      const data = await response.json();
      if (!response.ok) setError(data.error || "We could not submit this request.");
      else setStage("success");
    } catch { setError("Network error. Please try again."); }
    finally { setBusy(false); }
  }
  if (stage === "success") return <section className="fonfix-cart-success"><span>✓</span><h1>Your repair request is in</h1><p>Fonfix will contact you to confirm the repair and booking details.</p><Link href="/repair/booking">Book another repair →</Link></section>;
  return <div className="fonfix-repair-cart-layout"><main className="fonfix-repair-cart-main">{stage === "cart" ? <><div className="fonfix-repair-cart-heading"><span className="repair-eyebrow">SHOPPING CART</span><h1>Choose your repair option</h1><p>Review your repair and select collection or an in-store appointment.</p></div><article className="fonfix-cart-repair-item"><div className="fonfix-cart-thumb">{item.brand}</div><div><h2>{item.model} Repair</h2><p>{item.repair}</p><small>Estimated service time: {item.duration} minutes</small></div><b>€{price.toFixed(2)} EUR</b></article><label className="repair-flow-label">Describe the fault with your device *<span>Please include the issue and any details that may help the repair team.</span><textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} /></label><div className="fonfix-cart-mode-grid">{modes.map((option) => <button type="button" key={option.id} className={mode === option.id ? "selected" : ""} onClick={() => { setMode(option.id); setDate(""); setTime(""); }}><span>{option.icon}</span><b>{option.title}</b><small>{option.description}</small></button>)}</div>{mode === "in_store" ? <><h2 className="fonfix-cart-section-title">Select a repair centre</h2><div className="fonfix-cart-store-grid">{item.offers.map((entry) => <button type="button" key={entry.storeId} className={storeId === entry.storeId ? "selected" : ""} onClick={() => { setStoreId(entry.storeId); setDate(""); setTime(""); }}><b>{entry.store}</b><small>{entry.address}</small><strong>€{entry.price.toFixed(2)}</strong></button>)}</div></> : <label className="repair-flow-label">Collection address *<textarea rows={2} value={address} onChange={(event) => setAddress(event.target.value)} /></label>}<label className="repair-flow-label">Choose a date<input type="date" min={today} value={date} onChange={(event) => { setDate(event.target.value); setTime(""); }} /></label>{mode === "in_store" && date && <><h2 className="fonfix-cart-section-title">Select an appointment time</h2><div className="repair-time-grid">{slots.map((slot) => <button type="button" className={time === slot ? "selected" : ""} key={slot} onClick={() => setTime(slot)}>{slot}</button>)}</div>{!slots.length && <p className="repair-flow-notice">There are no appointment times at this repair centre on that date.</p>}</>}<div className="fonfix-cart-actions"><Link href="/repair/booking">Continue shopping</Link><button type="button" disabled={!description.trim() || !date || (mode === "in_store" ? !time || !offer : !address.trim())} onClick={() => setStage("checkout")}>Continue to checkout →</button></div></> : <><div className="fonfix-repair-cart-heading"><span className="repair-eyebrow">CHECKOUT</span><h1>Your details</h1><p>Confirm your contact information to send this repair request.</p></div><div className="fonfix-cart-contact-grid"><label className="repair-flow-label">Full name *<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></label><label className="repair-flow-label">Phone number *<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" /></label><label className="repair-flow-label">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label></div><div className="fonfix-cart-review"><p><span>Device</span><b>{item.model}</b></p><p><span>Repair</span><b>{item.repair}</b></p><p><span>Service option</span><b>{modes.find((option) => option.id === mode)?.title}</b></p><p><span>Date and time</span><b>{date} {time}</b></p><p><span>Subtotal</span><b>€{price.toFixed(2)} EUR</b></p></div><label className="repair-flow-terms"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />I agree to the <Link href="/pages/terms-conditions-1">Terms & Conditions</Link></label>{error && <p className="repair-flow-error" role="alert">{error}</p>}<div className="fonfix-cart-actions"><button type="button" onClick={() => setStage("cart")}>← Back to cart</button><button type="button" disabled={!name.trim() || !phone.trim() || !accepted || busy} onClick={submit}>{busy ? "Submitting…" : "Confirm repair request"}</button></div></>}</main><aside className="fonfix-cart-summary"><h2>Subtotal</h2><strong>€{price.toFixed(2)} EUR</strong><p>Tax included. Collection fees confirmed by the repair centre.</p><div><span>Repair service</span><b>€{price.toFixed(2)}</b></div><div><span>Appointment option</span><b>{mode === "in_store" ? "In-store" : "Collection"}</b></div></aside></div>;
}
