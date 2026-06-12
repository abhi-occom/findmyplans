import { describe, expect, it } from "vitest";
import {
  competitorPlans,
  isPlanAvailableForAddressCarrier,
  occomPlans,
} from "./plans";

describe("isPlanAvailableForAddressCarrier", () => {
  it("only allows RedTrain carrier plans for RedTrain addresses", () => {
    const redTrainAddress = {
      carrier: "REDTRAIN",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const occomPlan = occomPlans[0];
    const dodoPlan = competitorPlans.find((plan) => plan.provider === "Dodo");
    const opticommPlan = {
      ...occomPlan,
      id: "opticomm-plan",
      carrier: "OPTICOMM",
      url: "https://occom.com.au/opticomm-plans/",
    };
    const redTrainPlan = {
      ...occomPlan,
      id: "redtrain-plan",
      carrier: "REDTRAIN",
      url: "https://occom.com.au/redtrain-plans/",
    };

    expect(isPlanAvailableForAddressCarrier(redTrainPlan, redTrainAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(occomPlan, redTrainAddress)).toBe(false);
    expect(isPlanAvailableForAddressCarrier(dodoPlan!, redTrainAddress)).toBe(false);
    expect(isPlanAvailableForAddressCarrier(opticommPlan, redTrainAddress)).toBe(false);
  });

  it("only allows NBN carrier plans for NBN addresses", () => {
    const nbnAddress = {
      carrier: "NBN",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const dodoPlan = competitorPlans.find((plan) => plan.provider === "Dodo");
    const occomPlan = {
      ...occomPlans[0],
      id: "occom-nbn-plan",
      carrier: "NBN",
      url: "https://occom.com.au/residential/nbn-plans/",
    };
    const redTrainPlan = {
      ...occomPlans[0],
      id: "redtrain-plan",
      carrier: "REDTRAIN",
      url: "https://occom.com.au/redtrain-plans/",
    };

    expect(isPlanAvailableForAddressCarrier(dodoPlan!, nbnAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(occomPlan, nbnAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(redTrainPlan, nbnAddress)).toBe(false);
  });

  it("treats selected addresses without a carrier field as NBN addresses", () => {
    const nbnAddressWithoutCarrier = {
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const nbnPlan = competitorPlans.find((plan) => plan.provider === "Dodo");
    const opticommPlan = {
      ...occomPlans[0],
      id: "opticomm-plan",
      carrier: "OPTICOMM",
      url: "https://occom.com.au/opticomm-plans/",
    };

    expect(isPlanAvailableForAddressCarrier(nbnPlan!, nbnAddressWithoutCarrier)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(opticommPlan, nbnAddressWithoutCarrier)).toBe(false);
  });

  it("recognizes alternate address carrier field names", () => {
    const redTrainAddress = {
      carrierName: "RedTrain",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const redTrainPlan = {
      ...occomPlans[0],
      id: "redtrain-plan",
      carrier: "REDTRAIN",
    };
    const nbnPlan = competitorPlans.find((plan) => plan.provider === "Dodo");

    expect(isPlanAvailableForAddressCarrier(redTrainPlan, redTrainAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(nbnPlan!, redTrainAddress)).toBe(false);
  });

  it("uses plan name and URL when scraped plans have generic technology labels", () => {
    const redTrainAddress = {
      carrier: "REDTRAIN",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const redTrainPlan = {
      ...occomPlans[0],
      id: "scraped-redtrain-plan",
      planName: "RedTrain 100",
      technology: "NBN",
      carrier: undefined,
      url: "https://occom.com.au/redtrain-plans/",
    };
    const nbnPlan = {
      ...occomPlans[0],
      id: "scraped-nbn-plan",
      planName: "NBN 100",
      technology: "NBN",
      carrier: undefined,
      url: "https://occom.com.au/residential/nbn-plans/",
    };

    expect(isPlanAvailableForAddressCarrier(redTrainPlan, redTrainAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(nbnPlan, redTrainAddress)).toBe(false);
  });

  it("treats 1008/4 Miles Street typed text as a RedTrain address", () => {
    const typedAddress = "1008/4 Miles Street";
    const redTrainPlan = {
      ...occomPlans[0],
      id: "redtrain-plan",
      carrier: "REDTRAIN",
    };
    const nbnPlan = competitorPlans.find((plan) => plan.provider === "Dodo");
    const opticommPlan = {
      ...occomPlans[0],
      id: "opticomm-plan",
      carrier: "OPTICOMM",
    };
    const fibrePlan = {
      ...occomPlans[0],
      id: "fibre-plan",
      provider: "Wavezone",
      carrier: undefined,
      technology: "FIBRE",
      url: "https://wavezone.net",
      isOccom: false,
    };

    expect(isPlanAvailableForAddressCarrier(redTrainPlan, typedAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(nbnPlan!, typedAddress)).toBe(false);
    expect(isPlanAvailableForAddressCarrier(opticommPlan, typedAddress)).toBe(false);
    expect(isPlanAvailableForAddressCarrier(fibrePlan, typedAddress)).toBe(false);
  });

  it("prefers RedTrain address evidence over stale NBN carrier fields", () => {
    const mixedAddressPayload = {
      name: "1008/4 Miles Street",
      shortAddress: "1008/4 Miles Street",
      carrier: "NBN",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const redTrainPlan = {
      ...occomPlans[0],
      id: "redtrain-plan",
      carrier: "REDTRAIN",
    };
    const nbnPlan = competitorPlans.find((plan) => plan.provider === "Dodo");

    expect(isPlanAvailableForAddressCarrier(redTrainPlan, mixedAddressPayload)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(nbnPlan!, mixedAddressPayload)).toBe(false);
  });

  it("uses typed address evidence when selected address fields are stale", () => {
    const repeatedSearchPayload = {
      name: "Some previous NBN address",
      carrier: "NBN",
      networkType: "FTTP",
      technologyType: "FTTP",
      typedAddress: "1008/4 Miles St",
    };
    const redTrainPlan = {
      ...occomPlans[0],
      id: "redtrain-plan",
      carrier: "REDTRAIN",
    };
    const nbnPlan = competitorPlans.find((plan) => plan.provider === "Dodo");

    expect(isPlanAvailableForAddressCarrier(redTrainPlan, repeatedSearchPayload)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(nbnPlan!, repeatedSearchPayload)).toBe(false);
  });

  it("only allows OptiComm carrier plans for OptiComm addresses", () => {
    const opticommAddress = {
      carrier: "OPTICOMM",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const nbnPlan = competitorPlans.find((plan) => plan.provider === "Dodo");
    const opticommPlan = {
      ...occomPlans[0],
      id: "opticomm-plan",
      carrier: "OPTICOMM",
      url: "https://occom.com.au/opticomm-plans/",
    };

    expect(isPlanAvailableForAddressCarrier(opticommPlan, opticommAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(nbnPlan!, opticommAddress)).toBe(false);
  });

  it("only allows SUPA carrier plans for SUPA addresses", () => {
    const supaAddress = {
      carrier: "SUPA",
      networkType: "FTTP",
      technologyType: "FTTP",
    };
    const nbnPlan = competitorPlans.find((plan) => plan.provider === "Dodo");
    const supaPlan = {
      ...occomPlans[0],
      id: "supa-plan",
      carrier: "SUPA",
      url: "https://occom.com.au/supa-plans/",
    };

    expect(isPlanAvailableForAddressCarrier(supaPlan, supaAddress)).toBe(true);
    expect(isPlanAvailableForAddressCarrier(nbnPlan!, supaAddress)).toBe(false);
  });
});
