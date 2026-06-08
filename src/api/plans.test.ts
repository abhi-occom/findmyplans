import { describe, expect, it } from "vitest";
import { normalizeScrapePlan } from "./plans";

describe("normalizeScrapePlan", () => {
  it("maps scrape API fields to frontend plan fields", () => {
    const plan = normalizeScrapePlan({
      provider: "telstra",
      plan_name: "Essential nbn",
      download_speed: 50,
      price: 109,
      promo_price: 89,
      network_type: "NBN",
      source_url: "https://example.com/plan",
    });

    expect(plan).toMatchObject({
      id: "telstra-essential-nbn-50-109",
      provider: "Telstra",
      planName: "Essential nbn",
      speed: 50,
      price: 109,
      promoPrice: 89,
      rating: 4.5,
      ratingCount: 0,
      technology: "NBN",
      url: "https://example.com/plan",
      states: ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"],
    });
  });

  it("maps scraped promo and original prices into table display fields", () => {
    const plan = normalizeScrapePlan({
      provider: "dodo",
      plan_name: "NBN 1000",
      download_speed: 1000,
      price: 109,
      original_price: 129,
      network_type: "NBN",
      source_url: "https://www.dodo.com/nbn",
    });

    expect(plan).toMatchObject({
      provider: "Dodo",
      planName: "NBN 1000",
      speed: 1000,
      price: 129,
      promoPrice: 109,
    });
  });

  it("skips records without required display fields", () => {
    expect(normalizeScrapePlan({ provider: "optus", price: 80 })).toBeNull();
  });
});
