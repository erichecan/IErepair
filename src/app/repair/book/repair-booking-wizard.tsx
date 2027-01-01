"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { RepairFlowConfig } from "@/lib/repair-flow-config";

type Offer = { storeId: number; store: string; address: string | null; eircode: string | null; phone: string | null; price: number; hours: Array<{ dayOfWeek: number; isClosed: boolean; openTime: string | null; closeTime: string | null }> };
type Repair = { repairServiceId: number; repairTypeId: number; name: string; nameEn: string; durationMinutes: number; priceMin: number; priceMax: number; offers: Offer[] };
type Model = { id: number; name: string; year: number | null; repairs: Repair[] };
type Brand = { id: number; name: string; models: Model[]; categoryId?: number };
type Category = { id: number; slug: string; name: string; nameEn: string; brands: Brand[] };
type Catalog = { categories: Category[] };
type Mode = "nationwide_collection" | "dublin_same_day" | "in_store";
const DEVICE_GROUPS = [
  { key: "smartphones", copyKey: "deviceGroupSmartphones", slugs: ["smartphone", "smartphones", "phone"] },
  { key: "tablets-laptops", copyKey: "deviceGroupTabletsLaptops", slugs: ["tablet", "laptop"] },
  { key: "wearables", copyKey: "deviceGroupWearables", slugs: ["wearable", "smartwatch", "smart-watch", "watch"] },
  { key: "e-scooters", copyKey: "deviceGroupEScooters", slugs: ["e-scooter", "scooter"] },
  { key: "other", copyKey: "deviceGroupOther", slugs: ["desktop", "console"] },
];

function dateToday() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
function BrandMark({ name }: { name: string }) {
  const normalized = name.toLowerCase();
  const logo = normalized === "apple" ? "/brands/apple.svg"
    : normalized === "samsung" ? "/brands/samsung.svg"
    : normalized === "google" || normalized === "google pixel" ? "/brands/google.svg"
    : normalized === "xiaomi" ? "/brands/xiaomi.svg"
    : null;
  if (logo) return <span className="repair-brand-mark"><img src={logo} alt="" /></span>;
  return <span className="repair-brand-mark" aria-hidden="true">{name === "Honor" ? "H" : "✦"}</span>;
}
function slotsFor(offer: Offer | undefined, date: string) {
  if (!offer || !date) return [];
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  const hours = offer.hours.find((item) => item.dayOfWeek === day);
  if (!hours || hours.isClosed || !hours.openTime || !hours.closeTime) return [];
  const [oh, om] = hours.openTime.split(":").map(Number); const [ch, cm] = hours.closeTime.split(":").map(Number);
  const result: string[] = [];
  for (let minute = oh * 60 + om; minute <= ch * 60 + cm - 30; minute += 30) result.push(`${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`);
  return result;
}

export default function RepairBookingWizard({ initialConfig }: { initialConfig: RepairFlowConfig }) {
  const params = useSearchParams();
  const [catalog, setCatalog] = useState<Catalog>({ categories: [] });
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<Mode>("in_store");
  const [groupKey, setGroupKey] = useState<string | null>("smartphones");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [brandId, setBrandId] = useState<number | null>(null);
  const [modelId, setModelId] = useState<number | null>(null);
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [storeId, setStoreId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => { const today = new Date(); return new Date(today.getFullYear(), today.getMonth(), 1); });
  const [address, setAddress] = useState("");
  const [faultDescription, setFaultDescription] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/public/repair-catalog").then((res) => res.json()).then((data: Catalog) => setCatalog(data)).catch(() => setError("Repair options could not be loaded. Please refresh the page.")).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    const requestedMode = params.get("mode");
    if (requestedMode === "nationwide_collection" || requestedMode === "dublin_same_day" || requestedMode === "in_store") setMode(requestedMode);
    const requestedDevice = params.get("device");
    if (["smartphones", "tablets-laptops", "wearables", "e-scooters"].includes(requestedDevice ?? "")) setGroupKey(requestedDevice);
    const requestedService = Number(params.get("repairServiceId"));
    if (requestedService > 0) setServiceId(requestedService);
    const requestedMerchant = Number(params.get("merchantId"));
    if (requestedMerchant > 0) setStoreId(requestedMerchant);
    const requestedModel = Number(params.get("modelId"));
    if (!requestedService && requestedModel > 0 && catalog.categories.length) {
      for (const c of catalog.categories) for (const b of c.brands) if (b.models.some((item) => item.id === requestedModel)) {
        setGroupKey(DEVICE_GROUPS.find((group) => group.slugs.includes(c.slug))?.key ?? null);
        setCategoryId(c.id); setBrandId(b.id); setModelId(requestedModel); setStep(1); return;
      }
    }
  }, [params, catalog]);

  const groups = DEVICE_GROUPS.map((group) => ({ ...group, title: initialConfig.copy[group.copyKey], categories: catalog.categories.filter((category) => group.slugs.includes(category.slug)) })).filter((group) => group.categories.length > 0);
  const selectedGroup = groups.find((group) => group.key === groupKey) ?? null;
  const brandOrder = ["Apple", "Samsung", "Google Pixel", "Google", "Xiaomi", "Honor", "Huawei", "Doro", "Other"];
  const groupBrands = (selectedGroup?.categories.flatMap((item) => item.brands.map((brand) => ({ ...brand, categoryId: item.id }))) ?? []).filter((brand) => selectedGroup?.key !== "smartphones" || ["apple", "samsung", "google", "google pixel", "xiaomi", "honor", "huawei", "doro"].includes(brand.name.toLowerCase())).sort((a, b) => {
    const rank = (name: string) => { const i = brandOrder.findIndex((entry) => entry.toLowerCase() === name.toLowerCase()); return i < 0 ? 99 : i; };
    return rank(a.name) - rank(b.name) || a.name.localeCompare(b.name);
  });
  const category = catalog.categories.find((item) => item.id === categoryId) ?? null;
  const brand = category?.brands.find((item) => item.id === brandId) ?? null;
  const model = brand?.models.find((item) => item.id === modelId) ?? null;
  const repair = model?.repairs.find((item) => item.repairServiceId === serviceId) ?? null;
  const offer = repair?.offers.find((item) => item.storeId === storeId) ?? null;
  const activeModes = initialConfig.modes.filter((item) => item.enabled);
  const slots = useMemo(() => slotsFor(offer ?? undefined, selectedDate), [offer, selectedDate]);
  const calendarCells = useMemo(() => {
    const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    const offset = first.getDay();
    return Array.from({ length: 42 }, (_, index) => {
      const day = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index - offset + 1);
      return { date: `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`, day: day.getDate(), inMonth: day.getMonth() === calendarMonth.getMonth() };
    });
  }, [calendarMonth]);
  const selectedModeConfig = initialConfig.modes.find((item) => item.id === mode) ?? initialConfig.modes[0];
  const priceText = repair ? repair.priceMin === repair.priceMax ? `€${repair.priceMin.toFixed(2)}` : `€${repair.priceMin.toFixed(2)}–€${repair.priceMax.toFixed(2)}` : "";

  useEffect(() => {
    if (groups.length && !groups.some((group) => group.key === groupKey)) setGroupKey(groups[0].key);
  }, [catalog, groupKey]);

  useEffect(() => {
    if (!serviceId || !catalog.categories.length) return;
    for (const c of catalog.categories) for (const b of c.brands) for (const m of b.models) if (m.repairs.some((item) => item.repairServiceId === serviceId)) {
      setGroupKey(DEVICE_GROUPS.find((group) => group.slugs.includes(c.slug))?.key ?? null); setCategoryId(c.id); setBrandId(b.id); setModelId(m.id); setStep(1); return;
    }
  }, [catalog, serviceId]);

  function chooseGroup(next: string) { setGroupKey(next); setCategoryId(null); setBrandId(null); setModelId(null); setServiceId(null); setStep(0); }
  function chooseBrand(next: Brand & { categoryId: number }) { setCategoryId(next.categoryId); setBrandId(next.id); setModelId(null); setServiceId(null); }
  function chooseModel(next: number) { setModelId(next); setServiceId(null); }
  function goRepairOption() {
    if (mode === "in_store" && repair?.offers.length && !repair.offers.some((item) => item.storeId === storeId)) setStoreId(repair.offers[0].storeId);
    setStep(2);
  }
  function dateAppointment(date: string, time?: string) {
    const iso = time ? `${date}T${time}:00` : `${date}T12:00:00`;
    const guessedUtc = new Date(`${iso}Z`);
    const offsetLabel = new Intl.DateTimeFormat("en", { timeZone: "Europe/Dublin", timeZoneName: "shortOffset" }).formatToParts(guessedUtc).find((part) => part.type === "timeZoneName")?.value ?? "GMT";
    const match = offsetLabel.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    const offsetMinutes = match ? (match[1] === "+" ? 1 : -1) * (Number(match[2]) * 60 + Number(match[3] ?? 0)) : 0;
    return new Date(guessedUtc.getTime() - offsetMinutes * 60_000).toISOString();
  }
  async function submit() {
    if (!repair) return;
    setSubmitting(true); setError("");
    try {
      const response = await fetch("/api/public/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceMode: mode, merchantId: mode === "in_store" ? storeId : undefined, repairServiceId: repair.repairServiceId, appointmentTime: dateAppointment(selectedDate, mode === "in_store" ? selectedTime : undefined), collectionAddress: mode === "in_store" ? undefined : address, faultDescription, termsAccepted: acceptedTerms, userName: name.trim(), userPhone: phone.trim(), userEmail: email.trim() || undefined }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "We could not submit the repair request."); return; }
      setResult(data);
    } catch { setError("Network error. Please try again."); }
    finally { setSubmitting(false); }
  }

  if (result) return <section className="repair-flow-success"><span className="repair-eyebrow">REQUEST RECEIVED</span><h2>{initialConfig.confirmation.title}</h2><p>{initialConfig.confirmation.description}</p><p className="repair-flow-reference">Reference: <strong>{String(result.orderNumber ?? "")}</strong></p><p>{model?.name} · {repair?.name} · {selectedModeConfig.title}</p><Link className="repair-primary-action" href="/repair/booking">Back to repair options</Link></section>;

  const canDeviceNext = Boolean(category && brand && model);
  const canRepairNext = Boolean(repair);
  const canModeNext = mode === "in_store" ? Boolean(offer && selectedDate && selectedTime) : Boolean(selectedDate && (!initialConfig.collectionAddress.required || address.trim()));
  const canSubmit = Boolean(name.trim() && phone.trim() && repair && (!initialConfig.faultDescription.required || faultDescription.trim()) && (!initialConfig.terms.required || acceptedTerms));

  return <section className="repair-flow-card">
    <div className="repair-flow-progress">{[initialConfig.steps.chooseDevice, initialConfig.steps.selectFault, initialConfig.steps.repairOption, initialConfig.steps.confirmation].map((label, index) => <div className={step === index ? "active" : step > index ? "complete" : ""} key={label}><i>{step > index ? "✓" : index + 1}</i><span>{label}</span></div>)}</div>
    {error && <p className="repair-flow-error" role="alert">{error}</p>}
    {loading ? <p>{initialConfig.copy.loading}</p> : catalog.categories.length === 0 ? <p>{initialConfig.copy.empty}</p> : <>
      {step === 0 && <div className="repair-flow-step"><span className="repair-eyebrow">STEP 1 — {initialConfig.steps.chooseDevice.toUpperCase()}</span><h2>{initialConfig.copy.deviceQuestion}</h2><div className="repair-category-tabs" role="tablist" aria-label={initialConfig.copy.deviceType}>{groups.filter((item) => ["smartphones", "tablets-laptops", "wearables", "e-scooters"].includes(item.key)).map((item) => <button type="button" role="tab" aria-selected={groupKey === item.key} key={item.key} className={groupKey === item.key ? "selected" : ""} onClick={() => chooseGroup(item.key)}><span aria-hidden="true">{item.key === "smartphones" ? "▯" : item.key === "tablets-laptops" ? "▱" : item.key === "wearables" ? "◷" : "⚡"}</span>{item.title}</button>)}</div>
        {selectedGroup && <><h3>{selectedGroup.key === "smartphones" ? "Select your smartphone manufacturer" : selectedGroup.key === "tablets-laptops" ? "Select your device manufacturer" : selectedGroup.key === "wearables" ? "Select your wearable manufacturer" : "Select your scooter manufacturer"}</h3><div className="repair-brand-grid">{groupBrands.map((item) => <button type="button" key={`${item.categoryId}-${item.id}`} className={categoryId === item.categoryId && brandId === item.id ? "selected" : ""} onClick={() => chooseBrand(item)}><BrandMark name={item.name} /><strong>{item.name === "Google" ? "Google Pixel" : item.name}</strong></button>)}{selectedGroup.key === "smartphones" && <Link className="repair-brand-other" href="/help/repair-quote"><span className="repair-brand-mark" aria-hidden="true">＋</span><strong>Other</strong><small>Request a price</small></Link>}</div><p className="repair-flow-hint">Select an option to continue to the available repair models or booking service.</p></>}
        {brand && <><h3>{initialConfig.copy.model}</h3><div className="repair-model-grid">{brand.models.map((item) => <button type="button" key={item.id} className={modelId === item.id ? "selected" : ""} onClick={() => chooseModel(item.id)}>{item.name}</button>)}</div></>}
        <div className="repair-help-grid"><article><span>ⓘ</span><h3>Can’t find your device?</h3><p>Tell us what needs repairing and we’ll help you request a repair price.</p><Link href="/pages/pricerequest">Request a repair quote →</Link></article><article><span>✓</span><h3>Could your repair be covered by warranty?</h3><p>If your device has an eligible manufacturer warranty fault, your repair may be covered at no charge.</p><Link href="/pages/warranty-status">Check warranty options →</Link></article></div>
        <div className="repair-flow-actions"><button type="button" className="repair-primary-action" disabled={!canDeviceNext} onClick={() => setStep(1)}>{initialConfig.copy.deviceContinue}</button></div>
      </div>}
      {step === 1 && <div className="repair-flow-step"><span className="repair-eyebrow">STEP 2 — {initialConfig.steps.selectFault.toUpperCase()}</span><h2>{model?.name} — {initialConfig.copy.faultTitle}</h2><p>{initialConfig.copy.faultIntro}</p><div className="repair-fault-grid">{model?.repairs.map((item) => <button type="button" key={item.repairServiceId} className={`repair-fault-card ${serviceId === item.repairServiceId ? "selected" : ""}`} onClick={() => setServiceId(item.repairServiceId)}><span>{item.name}</span><strong>{item.priceMin === 0 && item.priceMax === 0 ? "Request a quote" : item.priceMin === item.priceMax ? `€${item.priceMin.toFixed(2)}` : `€${item.priceMin.toFixed(2)}–€${item.priceMax.toFixed(2)}`}</strong><small>{item.durationMinutes ? `${item.durationMinutes} min` : "Time confirmed by the shop"}</small></button>)}</div>{repair?.priceMin === 0 && <p className="repair-flow-notice">{initialConfig.estimateNotice}</p>}{repair?.name.toLowerCase().includes("diagnostic") && <p className="repair-flow-notice">{initialConfig.diagnosticNotice}</p>}<div className="repair-flow-actions"><button type="button" className="repair-secondary-action" onClick={() => setStep(0)}>{initialConfig.copy.back}</button><button type="button" className="repair-primary-action" disabled={!canRepairNext} onClick={goRepairOption}>{initialConfig.copy.faultContinue}</button></div></div>}
      {step === 2 && <div className="repair-flow-step"><span className="repair-eyebrow">STEP 3 — {initialConfig.steps.repairOption.toUpperCase()}</span><h2>{initialConfig.copy.modeTitle}</h2><div className="fonfix-repair-item"><div><small>YOUR REPAIR</small><strong>{model?.name} · {repair?.name}</strong><span>{brand?.name} {model?.year ? `· ${model.year}` : ""}</span></div><b>{priceText || "Request a quote"}</b></div><label className="repair-flow-label">{initialConfig.faultDescription.label}{initialConfig.faultDescription.required ? " *" : ""}<span>{initialConfig.faultDescription.helpText}</span><textarea rows={4} value={faultDescription} onChange={(event) => setFaultDescription(event.target.value)} /></label><div className="repair-mode-grid">{activeModes.map((item) => <button type="button" key={item.id} className={mode === item.id ? "selected" : ""} onClick={() => { setMode(item.id); setSelectedDate(""); setSelectedTime(""); setStoreId(null); }}><strong>{item.title}</strong><span>{item.description}</span><small>{item.fee === null ? item.feeLabel : `€${item.fee.toFixed(2)}`}</small></button>)}</div>
        {mode === "in_store" ? <><h3>{initialConfig.copy.shopTitle}</h3><div className="repair-shop-choice-grid">{repair?.offers.map((item) => <button type="button" key={item.storeId} className={storeId === item.storeId ? "selected" : ""} onClick={() => { setStoreId(item.storeId); setSelectedDate(""); setSelectedTime(""); }}><strong>{item.store}</strong><span>{item.address}</span><small>€{item.price.toFixed(2)}</small></button>)}</div>{offer && <><div className="repair-flow-label repair-calendar-field"><span>{initialConfig.copy.dateLabel}</span><button type="button" className="repair-calendar-trigger" aria-expanded={calendarOpen} onClick={() => setCalendarOpen(!calendarOpen)}><span aria-hidden="true">▦</span>{selectedDate ? new Intl.DateTimeFormat("en-IE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Dublin" }).format(new Date(`${selectedDate}T12:00:00Z`)) : "Choose a date"}</button>{calendarOpen && <div className="repair-calendar-popover"><div className="repair-calendar-heading"><button type="button" aria-label="Previous month" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>‹</button><strong>{new Intl.DateTimeFormat("en-IE", { month: "long", year: "numeric" }).format(calendarMonth)}</strong><button type="button" aria-label="Next month" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>›</button></div><div className="repair-calendar-grid repair-calendar-weekdays">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span key={day}>{day}</span>)}</div><div className="repair-calendar-grid">{calendarCells.map((cell) => <button type="button" key={cell.date} disabled={!cell.inMonth || cell.date < dateToday()} className={`${cell.inMonth ? "" : "outside-month"} ${selectedDate === cell.date ? "selected" : ""}`} onClick={() => { setSelectedDate(cell.date); setSelectedTime(""); setCalendarOpen(false); }}>{cell.day}</button>)}</div></div>}</div>{selectedDate && <><h3>{initialConfig.copy.timeTitle}</h3><div className="repair-time-grid">{slots.map((time) => <button type="button" className={selectedTime === time ? "selected" : ""} key={time} onClick={() => setSelectedTime(time)}>{time}</button>)}</div>{slots.length === 0 && <p className="repair-flow-notice">This shop has no available appointment times on that date.</p>}</>}</>}</> : <><label className="repair-flow-label">{initialConfig.copy.collectionDateLabel}<input type="date" min={dateToday()} value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>{initialConfig.collectionAddress.required && <label className="repair-flow-label">{initialConfig.collectionAddress.label}<textarea value={address} onChange={(event) => setAddress(event.target.value)} rows={3} /></label>}<p className="repair-flow-notice">{selectedModeConfig.fee === null ? selectedModeConfig.feeLabel : `Collection fee: €${selectedModeConfig.fee.toFixed(2)}. This request does not take payment.`}</p></>}
        <div className="repair-flow-actions"><button type="button" className="repair-secondary-action" onClick={() => setStep(1)}>{initialConfig.copy.back}</button><button type="button" className="repair-primary-action" disabled={!canModeNext} onClick={() => setStep(3)}>{initialConfig.copy.continue}</button></div>
      </div>}
      {step === 3 && <div className="repair-flow-step"><span className="repair-eyebrow">STEP 4 — {initialConfig.steps.confirmation.toUpperCase()}</span><h2>{initialConfig.copy.detailsTitle}</h2><div className="repair-flow-contact-grid"><label className="repair-flow-label">{initialConfig.copy.nameLabel}<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></label><label className="repair-flow-label">{initialConfig.copy.phoneLabel}<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" /></label><label className="repair-flow-label">{initialConfig.copy.emailLabel}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label></div><label className="repair-flow-terms"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />{initialConfig.terms.required ? <Link href={initialConfig.terms.url}>{initialConfig.terms.label}</Link> : initialConfig.terms.label}</label><div className="repair-flow-summary"><p><span>Device</span><strong>{model?.name}</strong></p><p><span>Repair</span><strong>{repair?.name} · {priceText}</strong></p><p><span>Option</span><strong>{selectedModeConfig.title}</strong></p>{mode === "in_store" ? <p><span>Shop and appointment</span><strong>{offer?.store} · {selectedDate} {selectedTime}</strong></p> : <p><span>Collection</span><strong>{selectedDate} · {address}</strong></p>}</div><div className="repair-flow-actions"><button type="button" className="repair-secondary-action" onClick={() => setStep(2)}>{initialConfig.copy.back}</button><button type="button" className="repair-primary-action" disabled={!canSubmit || submitting} onClick={submit}>{submitting ? initialConfig.copy.submitting : initialConfig.copy.submit}</button></div></div>}
    </>}
  </section>;
}
