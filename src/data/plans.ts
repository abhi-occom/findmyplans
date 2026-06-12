export interface Plan {
  id: string;
  provider: string;
  planName: string;
  speed: number;
  price: number;
  promoPrice?: number;
  rating: number;
  ratingCount: number;
  technology: string;
  badge?: string;
  states: string[];
  postcodes?: string[];
  isOccom?: boolean;
  carrier?: string;
  url?: string;
}

export type CarrierNetwork = "NBN" | "OPTICOMM" | "REDTRAIN" | "SUPA";

// ── Provider activation URLs ─────────────────────────────────
// Public sign-up / plan pages for each ISP. Used by the "Activate Plan"
// button in the comparison table.
export const providerUrls: Record<string, string> = {
  Occom: "https://occom.com.au/residential/nbn-plans/",
  Superloop: "https://www.superloop.com/internet/nbn-plans",
  "Aussie Broadband": "https://www.aussiebroadband.com.au/internet/nbn-plans/",
  Telstra: "https://www.telstra.com.au/internet/nbn",
  TPG: "https://www.tpg.com.au/nbn",
  Optus: "https://www.optus.com.au/broadband-nbn/nbn-plans",
  Belong: "https://www.belong.com.au/internet/nbn-plans",
  iiNet: "https://www.iinet.net.au/internet-products/broadband/nbn/",
  Spintel: "https://www.spintel.net.au/nbn",
  Tangerine: "https://www.tangerinetelecom.com.au/nbn-plans",
  Vodafone: "https://www.vodafone.com.au/internet/nbn-plans",
  Exetel: "https://www.exetel.com.au/internet/nbn",
  Dodo: "https://www.dodo.com/nbn",
};

// Occom serves multiple wholesale networks. Pick the matching plans page
// based on the carrier/network reported by the address API.
export const occomNetworkUrls: Record<string, string> = {
  NBN: "https://occom.com.au/residential/nbn-plans/",
  OPTICOMM: "https://occom.com.au/opticomm-plans/",
  REDTRAIN: "https://occom.com.au/redtrain-plans/",
  SUPA: "https://occom.com.au/supa-plans/",
};

export function normaliseCarrier(carrier?: string | null): CarrierNetwork | null {
  if (!carrier) return null;
  const c = carrier.toString().toUpperCase();
  if (/\bMILES\s+(STREET|ST)\b/.test(c)) return "REDTRAIN";
  if (c.includes("OPTICOMM") || c.includes("OPTI COMM")) return "OPTICOMM";
  if (c.includes("REDTRAIN") || c.includes("RED TRAIN")) return "REDTRAIN";
  if (c.includes("SUPA")) return "SUPA";
  if (c.includes("NBN")) return "NBN";
  return null;
}

export function getPlanCarrier(plan: Plan): CarrierNetwork | null {
  return (
    normaliseCarrier(plan.carrier) ||
    normaliseCarrier(plan.url) ||
    normaliseCarrier(plan.planName) ||
    normaliseCarrier(plan.technology) ||
    (plan.isOccom ? null : normaliseCarrier(providerUrls[plan.provider]))
  );
}

function getAddressCarrier(
  carrierOrAddress?: string | AddressLike | null
): string | null {
  if (!carrierOrAddress) return null;
  if (typeof carrierOrAddress === "string") return carrierOrAddress;

  const addressValues = Object.values(carrierOrAddress)
    .filter((value): value is string | number => ["string", "number"].includes(typeof value))
    .map((value) => value.toString());

  const explicitCarrierValues = [
    carrierOrAddress.carrier,
    carrierOrAddress.carrierName,
    carrierOrAddress.carrier_name,
    carrierOrAddress.networkCarrier,
    carrierOrAddress.network_carrier,
    carrierOrAddress.selectedCarrier,
  ]
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.toString());

  const privateNetwork = addressValues
    .map((value) => normaliseCarrier(value))
    .find((network) => network && network !== "NBN");
  if (privateNetwork) return privateNetwork;

  const explicitNetwork = explicitCarrierValues
    .map((value) => normaliseCarrier(value))
    .find((network) => network);
  if (explicitNetwork) return explicitNetwork;

  const nbnNetwork = addressValues
    .map((value) => normaliseCarrier(value))
    .find((network) => network === "NBN");
  if (nbnNetwork) return nbnNetwork;

  return "NBN";
}

export function resolveAddressCarrier(
  carrierOrAddress?: string | AddressLike | null
): CarrierNetwork | null {
  return normaliseCarrier(getAddressCarrier(carrierOrAddress));
}

export function isPlanForCarrier(plan: Plan, carrier?: CarrierNetwork | null): boolean {
  if (!carrier) return true;
  return getPlanCarrier(plan) === carrier;
}

// Address payload from the address API; we pass-through all fields as URL
// params so the Occom site can prefill its qualification + checkout flow.
export interface AddressLike {
  name?: string;
  shortAddress?: string;
  postcode?: string;
  stateTerritoryCode?: string;
  localityName?: string;
  networkType?: string;
  network_type?: string;
  technologyType?: string;
  technology_type?: string;
  carrier?: string;
  carrierName?: string;
  carrier_name?: string;
  networkCarrier?: string;
  network_carrier?: string;
  [key: string]: unknown;
}

function buildOccomQuery(address?: AddressLike | null): string {
  if (!address) return "";
  const shortAddr = (address.shortAddress || address.name || "").toString();
  const suburb = (address.localityName || "").toString();
  const state = (address.stateTerritoryCode || "").toString();
  const code = (address.postcode || "").toString();
  const network = (address.networkType || address.technologyType || "")
    .toString()
    .toUpperCase();
  const carrier = (address.carrier || "").toString().toUpperCase();

  // search-address: shortAddress (commas stripped) + suburb + state + postcode
  const searchAddress = [shortAddr.replace(/,/g, ""), suburb, state, code]
    .filter(Boolean)
    .join(" ");

  // isFttp = Y only when the line is on an Occom-owned FTTP network
  // (OptiComm / SUPA). NBN FTTP stays N to match Occom's URL convention.
  const isFttp = /OPTICOMM|SUPA/.test(carrier) ? "Y" : "N";

  // Preserve key order to match Occom's expected URL signature exactly.
  const ordered: [string, string][] = [
    ["search-address", searchAddress],
    ["carrier", carrier],
    ["code", code],
    ["suburb", suburb],
    ["state", state],
    ["sAddress", shortAddr],
    ["isFttp", isFttp],
    ["networkType", network],
    ["promoCode", ""],
    ["capacity", ""],
    ["ndc", "FALSE"],
    ["reason", ""],
    ["project", ""],
  ];
  const qs = ordered
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  return `?${qs}`;
}

export function getPlanUrl(
  plan: Plan,
  carrierOrAddress?: string | AddressLike | null
): string {
  const address: AddressLike | null =
    carrierOrAddress && typeof carrierOrAddress === "object"
      ? (carrierOrAddress as AddressLike)
      : null;
  const carrier = getAddressCarrier(carrierOrAddress);

  if (plan.isOccom) {
    const net = normaliseCarrier(carrier);
    const base = (net && occomNetworkUrls[net]) || occomNetworkUrls.NBN;
    return `${base}${buildOccomQuery(address)}`;
  }
  return plan.url ?? providerUrls[plan.provider] ?? "#";
}

export function isPlanAvailableForAddressCarrier(
  plan: Plan,
  carrierOrAddress?: string | AddressLike | null
): boolean {
  const addressNetwork = resolveAddressCarrier(carrierOrAddress);
  if (!addressNetwork) return true;

  return isPlanForCarrier(plan, addressNetwork);
}

// ── Occom Plans ──────────────────────────────────────────────
// Source: https://occom.com.au/residential/nbn-plans/ (public pricing)
// These should be updated from Occom's public website or a backend endpoint.
export const occomPlans: Plan[] = [
  {
    id: "oc-1",
    provider: "Occom",
    planName: "Hyper 2000",
    speed: 2000,
    price: 185,
    promoPrice: 165,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
  {
    id: "oc-2",
    provider: "Occom",
    planName: "Lightning 1000",
    speed: 1000,
    price: 115,
    promoPrice: 105,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
  {
    id: "oc-3",
    provider: "Occom",
    planName: "Ultra 750",
    speed: 750,
    price: 98,
    promoPrice: 93,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
  {
    id: "oc-4",
    provider: "Occom",
    planName: "Turbo 500",
    speed: 500,
    price: 90,
    promoPrice: 85,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
  {
    id: "oc-5",
    provider: "Occom",
    planName: "Superfast 100",
    speed: 100,
    price: 90,
    promoPrice: 80,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
  {
    id: "oc-6",
    provider: "Occom",
    planName: "Boost Plus 50",
    speed: 50,
    price: 85,
    promoPrice: 75,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP/FTTN/HFC",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
  {
    id: "oc-7",
    provider: "Occom",
    planName: "Boost 25",
    speed: 25,
    price: 70,
    promoPrice: 60,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP/FTTN/HFC",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
  {
    id: "oc-8",
    provider: "Occom",
    planName: "Basic 12",
    speed: 12,
    price: 58,
    promoPrice: 48,
    rating: 4.9,
    ratingCount: 13000,
    technology: "FTTP/FTTN/HFC",
    states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
    isOccom: true,
  },
];

// ── Competitor Plans (static sample data) ────────────────────
export const competitorPlans: Plan[] = [
  { id: "dodo-1000", provider: "Dodo", planName: "NBN 1000", speed: 1000, price: 129, promoPrice: 109, rating: 3.9, ratingCount: 4200, technology: "FTTP", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"], url: "https://www.dodo.com/nbn" },
  { id: "1", provider: "Superloop", planName: "Home Fast 100", speed: 100, price: 69, rating: 4.6, ratingCount: 2841, technology: "FTTP/HFC", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "2", provider: "Aussie Broadband", planName: "Everyday 100", speed: 100, price: 79, rating: 4.5, ratingCount: 5120, technology: "FTTP/HFC", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "3", provider: "Telstra", planName: "Essential Plus", speed: 50, price: 85, rating: 3.8, ratingCount: 12400, technology: "FTTP/FTTN/HFC", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "4", provider: "TPG", planName: "S Bundle", speed: 50, price: 60, rating: 3.5, ratingCount: 3200, technology: "FTTN/FTTB", states: ["NSW","VIC","QLD","SA","WA"] },
  { id: "5", provider: "Optus", planName: "Internet Everyday", speed: 50, price: 75, rating: 3.6, ratingCount: 4100, technology: "FTTP/HFC", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT"] },
  { id: "6", provider: "Belong", planName: "Starter", speed: 25, price: 55, rating: 4.0, ratingCount: 1800, technology: "FTTN/FTTB", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "7", provider: "iiNet", planName: "iiNet 100", speed: 100, price: 75, rating: 3.9, ratingCount: 2900, technology: "FTTP/HFC", states: ["NSW","VIC","QLD","SA","WA","TAS"] },
  { id: "8", provider: "Spintel", planName: "Superfast", speed: 250, price: 89, rating: 4.2, ratingCount: 960, technology: "FTTP", states: ["NSW","VIC","QLD","SA"] },
  { id: "9", provider: "Tangerine", planName: "XL Speed Boost", speed: 250, price: 85, rating: 4.3, ratingCount: 1100, technology: "FTTP", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT"] },
  { id: "10", provider: "Vodafone", planName: "Superfast 100", speed: 100, price: 70, rating: 3.7, ratingCount: 2200, technology: "FTTP/HFC", states: ["NSW","VIC","QLD"] },
  { id: "11", provider: "Exetel", planName: "Unlimited 50", speed: 50, price: 59, rating: 3.8, ratingCount: 1500, technology: "FTTN/FTTB", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "12", provider: "Superloop", planName: "Home Superfast 250", speed: 250, price: 89, rating: 4.6, ratingCount: 2841, technology: "FTTP", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "13", provider: "Aussie Broadband", planName: "Superfast 250", speed: 250, price: 99, rating: 4.5, ratingCount: 5120, technology: "FTTP", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "14", provider: "Telstra", planName: "Premium", speed: 500, price: 140, rating: 3.8, ratingCount: 12400, technology: "FTTP", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "15", provider: "Superloop", planName: "Home Ultrafast 1000", speed: 1000, price: 109, rating: 4.6, ratingCount: 2841, technology: "FTTP", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "16", provider: "Aussie Broadband", planName: "Ultrafast 1000", speed: 1000, price: 129, rating: 4.5, ratingCount: 5120, technology: "FTTP", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "17", provider: "TPG", planName: "XL Bundle", speed: 100, price: 75, rating: 3.5, ratingCount: 3200, technology: "FTTP/HFC", states: ["NSW","VIC","QLD","SA","WA"] },
  { id: "18", provider: "Belong", planName: "Fast", speed: 50, price: 65, rating: 4.0, ratingCount: 1800, technology: "FTTN/FTTB/HFC", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
  { id: "19", provider: "Tangerine", planName: "Standard Speed", speed: 25, price: 45, rating: 4.3, ratingCount: 1100, technology: "FTTN/FTTB", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT"] },
  { id: "20", provider: "Exetel", planName: "Unlimited 100", speed: 100, price: 69, rating: 3.8, ratingCount: 1500, technology: "FTTP/HFC", states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"] },
];

// ── Combined dataset ─────────────────────────────────────────
export const plans: Plan[] = [...occomPlans, ...competitorPlans];

// ── Placeholder fetch for production Occom data ──────────────
// In production, replace this with a real API call or CMS fetch
export async function fetchOccomPlans(): Promise<Plan[]> {
  // TODO: Fetch from https://occom.com.au/residential/nbn-plans/ or a backend endpoint
  return occomPlans;
}

// ── Cohort types ─────────────────────────────────────────────
export type Cohort = "gaming" | "wfh" | "streaming" | "study";
export type SubOption = string;

export const cohortConfig: Record<Cohort, {
  label: string;
  icon: string;
  description: string;
  subQuestion: string;
  subOptions: { label: string; value: SubOption }[];
  badgeLabel: string;
  secondaryBadges: string[];
}> = {
  gaming: {
    label: "Gaming",
    icon: "gaming",
    description: "Low latency and high speeds for competitive and casual gaming.",
    subQuestion: "What type of gamer are you?",
    subOptions: [
      { label: "Casual gaming", value: "casual" },
      { label: "Competitive gaming", value: "competitive" },
    ],
    badgeLabel: "Best for Gaming",
    secondaryBadges: ["Low-latency pick", "High-speed option"],
  },
  wfh: {
    label: "Work From Home",
    icon: "wfh",
    description: "Reliable speeds for video calls, uploads, and multiple devices.",
    subQuestion: "How many people work from home?",
    subOptions: [
      { label: "Solo use", value: "solo" },
      { label: "Household use", value: "household" },
    ],
    badgeLabel: "Best for Work From Home",
    secondaryBadges: ["Reliable for video calls", "Balanced performance"],
  },
  streaming: {
    label: "Streaming",
    icon: "streaming",
    description: "Smooth 4K streaming across all your devices without buffering.",
    subQuestion: "How many screens at once?",
    subOptions: [
      { label: "One screen", value: "one" },
      { label: "Multiple screens", value: "multiple" },
    ],
    badgeLabel: "Great for Streaming",
    secondaryBadges: ["Smooth multi-screen viewing", "Ideal for HD and 4K"],
  },
  study: {
    label: "Study From Home",
    icon: "study",
    description: "Affordable and reliable for online classes and research.",
    subQuestion: "What kind of study work?",
    subOptions: [
      { label: "Basic browsing & classes", value: "basic" },
      { label: "Heavy downloads & projects", value: "heavy" },
    ],
    badgeLabel: "Best value for Study",
    secondaryBadges: ["Reliable for classes", "Practical everyday pick"],
  },
};

// ── Scoring engine ───────────────────────────────────────────
export function scorePlan(plan: Plan, cohort: Cohort, subOption?: SubOption): number {
  let score = 0;
  const isFibreCapable = /FTTP|HFC/.test(plan.technology);

  // Occom credibility boost: higher rating and strong reviews earn a modest advantage
  if (plan.isOccom) {
    score += 80; // trusted provider bump
  }

  switch (cohort) {
    case "gaming":
      score += plan.speed * 2;
      if (isFibreCapable) score += 200;
      score += plan.rating * 40;
      if (plan.speed < 50) score -= 300;
      if (subOption === "competitive") {
        score += plan.speed * 1.5;
        if (plan.speed >= 250) score += 300;
      }
      break;
    case "wfh":
      score += plan.rating * 60;
      if (plan.speed >= 50 && plan.speed <= 250) score += 200;
      if (plan.speed >= 100) score += 100;
      if (isFibreCapable) score += 100;
      if (subOption === "household") {
        score += plan.speed * 1.2;
        if (plan.speed >= 100) score += 200;
      } else {
        if (plan.speed >= 50) score += 150;
      }
      break;
    case "streaming":
      if (plan.speed >= 50) score += 200;
      if (plan.speed >= 100) score += 150;
      score += plan.rating * 30;
      const effectivePrice = plan.promoPrice ?? plan.price;
      score += (plan.speed / effectivePrice) * 100;
      if (subOption === "multiple") {
        if (plan.speed >= 100) score += 300;
        score += plan.speed * 1.5;
      } else {
        if (plan.speed >= 50) score += 200;
      }
      break;
    case "study":
      const studyPrice = plan.promoPrice ?? plan.price;
      score += (100 - studyPrice) * 3;
      score += plan.rating * 40;
      if (plan.speed >= 25) score += 100;
      if (plan.speed >= 50) score += 50;
      if (subOption === "heavy") {
        if (plan.speed >= 100) score += 200;
        score += plan.speed;
      } else {
        score += 100;
      }
      break;
  }

  return score;
}

export function getRecommendedIds(
  planList: Plan[],
  cohort: Cohort,
  subOption?: SubOption,
  topN = 5
): Set<string> {
  const scored = planList
    .map((p) => ({ id: p.id, score: scorePlan(p, cohort, subOption) }))
    .sort((a, b) => b.score - a.score);
  return new Set(scored.slice(0, topN).map((s) => s.id));
}

export function rankPlans(
  planList: Plan[],
  cohort: Cohort,
  subOption?: SubOption
): Plan[] {
  return [...planList].sort(
    (a, b) => scorePlan(b, cohort, subOption) - scorePlan(a, cohort, subOption)
  );
}

export function getDisplayPrice(plan: Plan): number {
  return plan.promoPrice ?? plan.price;
}
