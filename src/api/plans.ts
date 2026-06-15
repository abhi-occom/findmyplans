import { Plan } from "@/data/plans";

const AU_STATES = ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"];
const DEFAULT_API_BASE_URL = "http://10.10.9.227:5000/";

export interface ScrapeApiPlan {
  id?: string | number;
  provider?: string;
  plan_name?: string;
  planName?: string;
  download_speed?: number | string | null;
  typical_evening_dl?: number | string | null;
  speed?: number | string | null;
  price?: number | string | null;
  promo_price?: number | string | null;
  promoPrice?: number | string | null;
  promotional_price?: number | string | null;
  discounted_price?: number | string | null;
  sale_price?: number | string | null;
  original_price?: number | string | null;
  originalPrice?: number | string | null;
  regular_price?: number | string | null;
  regularPrice?: number | string | null;
  standard_price?: number | string | null;
  standardPrice?: number | string | null;
  was_price?: number | string | null;
  wasPrice?: number | string | null;
  carrier?: string | null;
  carrier_name?: string | null;
  carrierName?: string | null;
  network_carrier?: string | null;
  networkCarrier?: string | null;
  network_type?: string | null;
  technology?: string | null;
  source_url?: string | null;
  url?: string | null;
  rating?: number | string | null;
  rating_count?: number | string | null;
  ratingCount?: number | string | null;
  states?: string[];
  postcodes?: string[];
  [key: string]: any; // Allow additional fields
}

interface ScrapeApiResponse {
  success?: boolean;
  plans?: ScrapeApiPlan[];
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toDisplayName(value: string): string {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase();
      if (lower === "tpg") return "TPG";
      if (lower === "iinet") return "iiNet";
      if (lower === "occom") return "Occom";
      return `${lower.charAt(0).toUpperCase()}${lower.slice(1)}`;
    })
    .join(" ");
}

function stableId(parts: Array<string | number>): string {
  return parts
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeScrapePlan(raw: ScrapeApiPlan): Plan | null {
  const providerRaw = raw.provider?.toString().trim();
  const planName = (raw.plan_name ?? raw.planName)?.toString().trim();
  const speed = toNumber(raw.download_speed ?? raw.typical_evening_dl ?? raw.speed);
  const parsedPrice = toNumber(raw.price);

  if (!providerRaw || !planName || speed === null || parsedPrice === null) return null;

  const explicitPromoPrice = toNumber(
    raw.promo_price ?? 
    raw.promoPrice ?? 
    raw.promotional_price ?? 
    raw.discounted_price ?? 
    raw.sale_price
  );
  const explicitOriginalPrice = toNumber(
    raw.original_price ??
    raw.originalPrice ??
    raw.regular_price ??
    raw.regularPrice ??
    raw.standard_price ??
    raw.standardPrice ??
    raw.was_price ??
    raw.wasPrice
  );

  let price = parsedPrice;
  let promoPrice = explicitPromoPrice;

  if (explicitOriginalPrice !== null && explicitOriginalPrice > parsedPrice) {
    price = explicitOriginalPrice;
    promoPrice = explicitPromoPrice ?? parsedPrice;
  } else if (explicitPromoPrice !== null && explicitPromoPrice > parsedPrice) {
    price = explicitPromoPrice;
    promoPrice = parsedPrice;
  }
  
  const rating = toNumber(raw.rating) ?? 4.5;
  const ratingCount = toNumber(raw.rating_count ?? raw.ratingCount) ?? 0;
  const provider = toDisplayName(providerRaw);
  const technology = (raw.network_type ?? raw.technology ?? "NBN").toString().toUpperCase();
  const carrier = (
    raw.carrier ??
    raw.carrier_name ??
    raw.carrierName ??
    raw.network_carrier ??
    raw.networkCarrier
  )?.toString();
  const url = (raw.source_url ?? raw.url)?.toString();
  const id = raw.id?.toString() || stableId([providerRaw, planName, speed, price]);

  // Debug logging for all plans
  console.log(`Plan: ${provider} - ${planName}`, {
    price,
    promoPrice,
    hasPromo: promoPrice !== null && promoPrice !== undefined,
  });

  return {
    id,
    provider,
    planName,
    speed,
    price,
    promoPrice: promoPrice ?? undefined,
    rating,
    ratingCount,
    technology,
    states: raw.states?.length ? raw.states : AU_STATES,
    postcodes: raw.postcodes,
    isOccom: provider.toLowerCase() === "occom",
    carrier,
    url,
  };
}

export async function fetchScrapePlans(): Promise<Plan[]> {
  const baseUrl = import.meta.env.VITE_SCRAPE_API_URL || DEFAULT_API_BASE_URL;
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/plans/all`);

  if (!response.ok) {
    throw new Error(`Plans API failed with status ${response.status}`);
  }

  const data = (await response.json()) as ScrapeApiResponse;
  if (data.success === false || !Array.isArray(data.plans)) {
    throw new Error("Plans API returned an invalid response");
  }

  return data.plans
    .map(normalizeScrapePlan)
    .filter((plan): plan is Plan => plan !== null);
}
