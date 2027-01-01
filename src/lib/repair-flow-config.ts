export type RepairModeConfig = {
  id: "nationwide_collection" | "dublin_same_day" | "in_store";
  title: string;
  description: string;
  fee: number | null;
  feeLabel: string;
  enabled: boolean;
};

export type RepairFlowConfig = {
  landing: { kicker: string; title: string; description: string; trustPoints: string[] };
  collectionEntry: { title: string; description: string; buttonText: string };
  inStoreEntry: { title: string; description: string; buttonText: string };
  steps: { chooseDevice: string; selectFault: string; repairOption: string; confirmation: string };
  copy: Record<string, string>;
  howSteps: Array<{ title: string; description: string }>;
  faq: Array<{ question: string; answer: string }>;
  modes: RepairModeConfig[];
  faultDescription: { required: boolean; label: string; helpText: string };
  terms: { url: string; label: string; required: boolean; details: string };
  estimateNotice: string;
  diagnosticNotice: string;
  collectionAddress: { required: boolean; label: string };
  confirmation: { title: string; description: string };
};

export const DEFAULT_REPAIR_FLOW_CONFIG: RepairFlowConfig = {
  landing: { kicker: "FONFIX DEVICE REPAIRS", title: "Get your device back in working order.", description: "Choose a repair and the option that suits you. Fonfix’s local team will confirm your request and any details before work begins.", trustPoints: ["Price shown before you submit", "Repairs handled by local Fonfix repair centres", "The team confirms arrangements with you"] },
  collectionEntry: { title: "Book a Collection Repair", description: "Arrange a device repair by collection.", buttonText: "Book a Collection Repair" },
  inStoreEntry: { title: "Book an In-Store Repair", description: "Choose a local shop and request an appointment.", buttonText: "Book an In-Store Repair" },
  steps: { chooseDevice: "Choose device", selectFault: "Select fault", repairOption: "Repair option", confirmation: "Confirmation" },
  copy: { requestKicker: "BOOK A REPAIR", requestTitle: "Let’s get your device fixed.", requestDescription: "Select your device and fault, then choose a local appointment or collection option.", howKicker: "FOUR SIMPLE STEPS", howTitle: "From device to repair request", popularKicker: "LIVE REPAIR PRICES", popularTitle: "Popular repairs", popularDescription: "Prices and availability come from the current repair catalogue.", shopsKicker: "LOCAL SUPPORT", shopsTitle: "Choose a repair centre", shopsDescription: "For in-store repairs, select the shop that works best for you.", faqKicker: "BEFORE YOU BOOK", faqTitle: "Repair information", deviceGroupSmartphones: "Smartphones", deviceGroupTabletsLaptops: "Tablets & Laptops", deviceGroupWearables: "Wearables", deviceGroupEScooters: "E-Scooters", deviceGroupOther: "Other devices", deviceQuestion: "What needs repairing?", deviceType: "Device type", manufacturer: "Select manufacturer", model: "Select model", deviceContinue: "Continue to faults →", faultTitle: "Select the repair you need", faultIntro: "Choose the repair you need. The price comes from the live repair catalogue.", faultContinue: "Choose repair option →", modeTitle: "Choose your repair option", shopTitle: "Choose your shop", dateLabel: "Choose a date", collectionDateLabel: "Choose a collection date", timeTitle: "Available appointment times", detailsTitle: "Your details", nameLabel: "Full name *", phoneLabel: "Phone number *", emailLabel: "Email (optional)", back: "← Back", continue: "Continue →", submit: "Send repair request", submitting: "Sending request…", loading: "Loading repair options…", empty: "No repair services are available yet. Please contact a repair centre.", termsFallback: "I agree to the repair request terms" },
  howSteps: [
    { title: "Choose your device", description: "Choose a device category, brand and model." },
    { title: "Select the repair", description: "Select the repair and see the available price." },
    { title: "Choose an option", description: "Choose collection or an in-store appointment." },
    { title: "Send your request", description: "Describe the fault and send your request to Fonfix." },
  ],
  faq: [
    { question: "What happens after I send a request?", answer: "The Fonfix team reviews your details and contacts you to confirm the repair and arrangements." },
    { question: "What if my repair needs a quote?", answer: "The shop will contact you to confirm the price before work begins." },
    { question: "Will you start work before confirming the price?", answer: "No. The repair details and price are confirmed with you before work begins." },
  ],
  modes: [
    { id: "nationwide_collection", title: "Nationwide Collection or Drop Off Service", description: "Arrange a repair from anywhere in Ireland.", fee: null, feeLabel: "Collection price confirmed at checkout", enabled: true },
    { id: "dublin_same_day", title: "Dublin City Same-Day Collection", description: "Request a same-day collection in Dublin City.", fee: null, feeLabel: "Collection price confirmed at checkout", enabled: true },
    { id: "in_store", title: "In-store appointment booking", description: "Choose a repair centre and available time.", fee: null, feeLabel: "No collection fee", enabled: true },
  ],
  faultDescription: { required: true, label: "Describe the fault with your device", helpText: "Include the symptoms and any details that may help the technician assess the repair." },
  terms: { url: "/repair/booking#repair-terms", label: "I agree to the repair request terms", required: true, details: "Submitting a repair request does not take payment or confirm that the repair has been accepted. Fonfix will confirm the repair, price, schedule and any collection arrangements with you before work begins." },
  estimateNotice: "This service requires a quote. The shop will contact you to confirm the price before work begins.",
  diagnosticNotice: "Where the catalogue shows a €49 diagnostic, the shop will confirm the fee and conditions with you before accepting the repair.",
  collectionAddress: { required: true, label: "Collection address" },
  confirmation: { title: "Repair request received", description: "The Fonfix team will contact you to confirm the repair arrangements." },
};

export function validateRepairFlowConfig(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "value must be a repair flow configuration object";
  const config = value as Record<string, unknown>;
  const required = ["landing", "collectionEntry", "inStoreEntry", "steps", "copy", "howSteps", "faq", "modes", "faultDescription", "terms", "estimateNotice", "diagnosticNotice", "collectionAddress", "confirmation"];
  const missing = required.filter((key) => !(key in config));
  if (missing.length) return `Missing required fields: ${missing.join(", ")}`;
  for (const field of ["landing", "collectionEntry", "inStoreEntry", "steps", "copy", "faultDescription", "terms", "collectionAddress", "confirmation"]) {
    const nested = config[field];
    if (!nested || typeof nested !== "object" || Array.isArray(nested)) return `${field} must be an object`;
  }
  const landing = config.landing as Record<string, unknown>;
  if (["kicker", "title", "description"].some((key) => typeof landing[key] !== "string") || !Array.isArray(landing.trustPoints) || landing.trustPoints.some((point) => typeof point !== "string")) return "landing requires kicker, title, description and trustPoints strings";
  const copy = config.copy as Record<string, unknown>;
  if (Object.values(copy).some((value) => typeof value !== "string") || Object.keys(DEFAULT_REPAIR_FLOW_CONFIG.copy).some((key) => typeof copy[key] !== "string")) return "copy must include all documented string labels";
  for (const field of ["howSteps", "faq"] as const) {
    const rows = config[field];
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row) || typeof (row as Record<string, unknown>).title !== "string" && typeof (row as Record<string, unknown>).question !== "string" || typeof (row as Record<string, unknown>).description !== "string" && typeof (row as Record<string, unknown>).answer !== "string")) return `${field} must be an array of title/description or question/answer strings`;
  }
  for (const field of ["collectionEntry", "inStoreEntry"]) {
    const entry = config[field] as Record<string, unknown>;
    if (["title", "description", "buttonText"].some((key) => typeof entry[key] !== "string")) return `${field} requires title, description and buttonText strings`;
  }
  const steps = config.steps as Record<string, unknown>;
  if (["chooseDevice", "selectFault", "repairOption", "confirmation"].some((key) => typeof steps[key] !== "string")) return "steps requires chooseDevice, selectFault, repairOption and confirmation strings";
  const fault = config.faultDescription as Record<string, unknown>;
  if (typeof fault.required !== "boolean" || typeof fault.label !== "string" || typeof fault.helpText !== "string") return "faultDescription requires required, label and helpText";
  const terms = config.terms as Record<string, unknown>;
  if (typeof terms.url !== "string" || (terms.url && ((!terms.url.startsWith("/") || terms.url.startsWith("//")) && !/^https:\/\//i.test(terms.url))) || typeof terms.label !== "string" || typeof terms.required !== "boolean" || typeof terms.details !== "string") return "terms requires a local path or HTTPS url, label, details and required";
  const collectionAddress = config.collectionAddress as Record<string, unknown>;
  if (typeof collectionAddress.required !== "boolean" || typeof collectionAddress.label !== "string") return "collectionAddress requires required and label";
  const confirmation = config.confirmation as Record<string, unknown>;
  if (typeof confirmation.title !== "string" || typeof confirmation.description !== "string") return "confirmation requires title and description";
  if (!Array.isArray(config.modes) || config.modes.length !== 3) return "modes must contain the three supported repair modes";
  const modes = config.modes as unknown[];
  const ids = modes.map((mode) => mode && typeof mode === "object" && !Array.isArray(mode) ? (mode as Record<string, unknown>).id : null);
  if (["nationwide_collection", "dublin_same_day", "in_store"].some((id) => !ids.includes(id)) || new Set(ids).size !== 3) return "modes must include nationwide_collection, dublin_same_day and in_store exactly once";
  if (!modes.some((mode) => mode && typeof mode === "object" && !Array.isArray(mode) && (mode as Record<string, unknown>).enabled === true)) return "at least one repair mode must be enabled";
  for (const [index, raw] of modes.entries()) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return `modes[${index}] must be an object`;
    const mode = raw as Record<string, unknown>;
    if (typeof mode.title !== "string" || typeof mode.description !== "string" || typeof mode.enabled !== "boolean" || typeof mode.feeLabel !== "string") return `modes[${index}] requires title, description, feeLabel and enabled`;
    if (mode.fee !== null && (typeof mode.fee !== "number" || !Number.isFinite(mode.fee) || mode.fee < 0)) return `modes[${index}].fee must be null or a non-negative number`;
  }
  if (typeof config.estimateNotice !== "string" || typeof config.diagnosticNotice !== "string") return "estimateNotice and diagnosticNotice must be strings";
  return null;
}
