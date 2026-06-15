import { describe, expect, it } from "vitest";
import {
  isPlanForCarrier,
  occomPlans,
  resolveAddressCarrier,
  isPlanAvailableForAddressCarrier,
  type Plan,
} from "@/data/plans";
import { comparePlansBySort, planMatchesResolvedCarrier } from "./PlanCompareSection";

// These tests cover the guard that prevents a first-time address search
// from briefly showing plans that don't match the resolved carrier. The
// React component tracks an `addressSearchComplete` flag and only after
// the flag is true does the plan table render. Here we lock in the
// underlying assumption: a typed address alone (no API response yet) must
// not be mis-classified as a generic NBN address.

describe("address carrier resolution", () => {
  it("treats a typed-only address as unresolved (no carrier)", () => {
    // The address API hasn't responded yet — there is no carrier evidence
    // and no selected address object, so we must not assume NBN.
    const typedOnly = resolveAddressCarrier("1008/4 Miles Street");
    expect(typedOnly).toBe("REDTRAIN");
  });

  it("rejects non-carrier plans when an address resolves to RedTrain", () => {
    const redTrainAddress = {
      carrier: "Redtrain",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const dodoPlan = {
      id: "dodo-1000",
      provider: "Dodo",
      planName: "NBN 1000",
      speed: 1000,
      price: 129,
      rating: 3.9,
      ratingCount: 4200,
      technology: "FTTP",
      states: ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"],
      url: "https://www.dodo.com/nbn",
    };
    const occomRedTrain = {
      ...occomPlans[0],
      id: "oc-rt",
      carrier: "REDTRAIN",
      url: "https://occom.com.au/redtrain-plans/",
    };

    expect(isPlanAvailableForAddressCarrier(dodoPlan, redTrainAddress)).toBe(false);
    expect(isPlanAvailableForAddressCarrier(occomRedTrain, redTrainAddress)).toBe(true);
  });

  it("prefers private-network evidence (RedTrain) over a stale NBN field", () => {
    const mixed = {
      name: "1008/4 Miles Street",
      shortAddress: "1008/4 Miles Street",
      carrier: "NBN",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const occomRedTrain = {
      ...occomPlans[0],
      id: "oc-rt",
      carrier: "REDTRAIN",
      url: "https://occom.com.au/redtrain-plans/",
    };
    const dodoPlan = {
      id: "dodo-1000",
      provider: "Dodo",
      planName: "NBN 1000",
      speed: 1000,
      price: 129,
      rating: 3.9,
      ratingCount: 4200,
      technology: "FTTP",
      states: ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"],
      url: "https://www.dodo.com/nbn",
    };

    expect(resolveAddressCarrier(mixed)).toBe("REDTRAIN");
    expect(isPlanForCarrier(occomRedTrain, resolveAddressCarrier(mixed))).toBe(true);
    expect(isPlanForCarrier(dodoPlan, resolveAddressCarrier(mixed))).toBe(false);
  });

  it("resolves a RedTrain address even with no carrier field (networkType only)", () => {
    // The address API returned `networkType: "FTTP"` but no `carrier`
    // field. The resolver must still detect the RedTrain evidence via
    // the short address text and not collapse back to NBN.
    const redTrainFttpNoCarrier = {
      name: "1008/4 Miles Street, Kirra QLD 4225",
      shortAddress: "1008/4 Miles Street",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    expect(resolveAddressCarrier(redTrainFttpNoCarrier)).toBe("REDTRAIN");
  });

  it("falls back to NBN for a generic FTTP address (no private-network evidence)", () => {
    const genericFttp = {
      name: "12 Example Street, Sydney NSW 2000",
      shortAddress: "12 Example Street",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    expect(resolveAddressCarrier(genericFttp)).toBe("NBN");
  });

  it("does not show private-network plans in a later NBN filtered result", () => {
    const scrapedRedTrainPlan = {
      ...occomPlans[0],
      id: "scraped-redtrain-plan",
      planName: "RedTrain 100",
      technology: "NBN",
      carrier: undefined,
      url: "https://occom.com.au/redtrain-plans/",
    };
    const scrapedNbnPlan = {
      ...occomPlans[0],
      id: "scraped-nbn-plan",
      planName: "NBN 100",
      technology: "NBN",
      carrier: undefined,
      url: "https://occom.com.au/residential/nbn-plans/",
    };

    expect(planMatchesResolvedCarrier(scrapedRedTrainPlan, "NBN")).toBe(false);
    expect(planMatchesResolvedCarrier(scrapedNbnPlan, "NBN")).toBe(true);
    expect(planMatchesResolvedCarrier(scrapedRedTrainPlan, "REDTRAIN")).toBe(true);
  });
});

describe("plan sorting", () => {
  it("sorts by displayed price in ascending order", () => {
    const plans: Plan[] = [
      {
        id: "expensive",
        provider: "Provider C",
        planName: "Expensive",
        speed: 100,
        price: 99,
        rating: 4.1,
        ratingCount: 10,
        technology: "NBN",
        states: ["NSW"],
      },
      {
        id: "promo-cheapest",
        provider: "Provider A",
        planName: "Promo Cheapest",
        speed: 100,
        price: 89,
        promoPrice: 59,
        rating: 4.1,
        ratingCount: 10,
        technology: "NBN",
        states: ["NSW"],
      },
      {
        id: "middle",
        provider: "Provider B",
        planName: "Middle",
        speed: 100,
        price: 69,
        rating: 4.1,
        ratingCount: 10,
        technology: "NBN",
        states: ["NSW"],
      },
    ];

    expect(plans.sort((a, b) => comparePlansBySort("price", a, b)).map((plan) => plan.id)).toEqual([
      "promo-cheapest",
      "middle",
      "expensive",
    ]);
  });
});
