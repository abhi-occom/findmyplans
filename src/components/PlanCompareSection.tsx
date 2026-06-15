import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw } from "lucide-react";
import {
  Plan,
  Cohort,
  SubOption,
  cohortConfig,
  rankPlans,
  getRecommendedIds,
  getDisplayPrice,
  getPlanUrl,
  getPlanCarrier,
  resolveAddressCarrier,
  plans as staticPlans,
  type CarrierNetwork,
} from "@/data/plans";
import { fetchScrapePlans } from "@/api/plans";
import SmartPlanFinder from "./SmartPlanFinder";
import { useT } from "@/i18n/LanguageContext";
import { TKey } from "@/i18n/translations";

const SPEED_FILTERS = [0, 25, 50, 100, 250, 500, 750, 1000];
const STATES = ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"];
export const SELECTED_ADDRESS_RELOAD_KEY = "planpal:selected-address-after-reload";
type SortKey = "price" | "speed" | "rating";

function starsStyle(rating: number): string {
  return `${(rating / 5) * 100}%`;
}

export function planMatchesResolvedCarrier(plan: Plan, carrier: CarrierNetwork | null): boolean {
  if (!carrier) return true;
  return getPlanCarrier(plan) === carrier;
}

export function comparePlansBySort(sortBy: SortKey, a: Plan, b: Plan): number {
  if (sortBy === "price") {
    const priceDelta = getDisplayPrice(a) - getDisplayPrice(b);
    if (priceDelta !== 0) return priceDelta;
  }

  if (sortBy === "speed") {
    const speedDelta = b.speed - a.speed;
    if (speedDelta !== 0) return speedDelta;
  }

  if (sortBy === "rating") {
    const ratingDelta = b.rating - a.rating;
    if (ratingDelta !== 0) return ratingDelta;
  }

  return a.provider.localeCompare(b.provider) || a.planName.localeCompare(b.planName);
}

interface AddressResult {
  id: string;
  name: string;
  shortAddress?: string;
  postcode?: string;
  stateTerritoryCode?: string;
  localityName?: string;
  networkType?: string;
  technologyType?: string;
  carrier?: string;
  [key: string]: unknown;
}

export default function PlanCompareSection() {
  const { t } = useT();
    const {
    data: apiPlans,
    isLoading: plansLoading,
    isError: plansError,
  } = useQuery({
    queryKey: ["scrape-plans"],
    queryFn: fetchScrapePlans,
    staleTime: 5 * 60 * 1000,
  });
  
  // Use API plans if available, otherwise fall back to static data
  const allPlans = apiPlans && apiPlans.length > 0 ? apiPlans : staticPlans;
  
  // Debug: Log all DODO plans
  useEffect(() => {
    const dodoPlans = allPlans.filter(p => p.provider.toLowerCase().includes('dodo'));
    console.log('=== DODO PLANS DEBUG ===');
    console.log('Total plans:', allPlans.length);
    console.log('DODO plans found:', dodoPlans.length);
    console.log('Using:', apiPlans && apiPlans.length > 0 ? 'API data' : 'Static data');
    dodoPlans.forEach(plan => {
      console.log(`${plan.planName}: price=$${plan.price}, promoPrice=$${plan.promoPrice || 'NONE'}`);
    });
  }, [allPlans, apiPlans]);
  const cohortLabelKey: Record<Cohort, TKey> = {
    gaming: "cohort.gaming",
    wfh: "cohort.wfh",
    streaming: "cohort.streaming",
    study: "cohort.study",
  };
  const [activeCohort, setActiveCohort] = useState<Cohort | null>(null);
  const [subOption, setSubOption] = useState<SubOption | null>(null);
  const [stateFilter, setStateFilter] = useState("");
  const [postcode, setPostcode] = useState("");
  const [suburb, setSuburb] = useState("");
  const [addressQuery, setAddressQuery] = useState("");
  const [addressResults, setAddressResults] = useState<AddressResult[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  // Tracks whether the address lookup for the current typed query has
  // finished. While a typed address is still unresolved we must NOT show
  // unfiltered plans, otherwise e.g. a RedTrain address briefly shows
  // NBN/Opticomm/fibre plans on the first search.
  const [addressSearchComplete, setAddressSearchComplete] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<AddressResult | null>(null);
  const [speedFilter, setSpeedFilter] = useState(0);
  const [sortBy, setSortBy] = useState<SortKey>("price");
  const [statusMsg, setStatusMsg] = useState("");
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);

  const [browseWithoutAddress, setBrowseWithoutAddress] = useState(false);
  const [scrollToResultsAfterReload, setScrollToResultsAfterReload] = useState(false);

  // Step 2 always starts locked on each fresh load — it only unlocks after
  // the user submits the lead-capture modal in the current session.
  const [step2Unlocked, setStep2Unlocked] = useState<boolean>(false);

  useEffect(() => {
    const saved = window.sessionStorage.getItem(SELECTED_ADDRESS_RELOAD_KEY);
    if (!saved) return;

    window.sessionStorage.removeItem(SELECTED_ADDRESS_RELOAD_KEY);
    try {
      const address = JSON.parse(saved) as AddressResult;
      const label = address.shortAddress || address.name || "";
      if (!label) return;

      addressLookupSeq.current += 1;
      setSelectedAddress(address);
      setAddressQuery(label);
      setAddressResults([]);
      setAddressSearchComplete(true);
      setAddressOpen(false);
      setCompareIds(new Set());
      setStep2Unlocked(true);
      setScrollToResultsAfterReload(true);
      setStatusMsg("");
      if (address.stateTerritoryCode) setStateFilter(address.stateTerritoryCode);
      if (address.postcode) setPostcode(address.postcode);
      if (address.localityName) setSuburb(address.localityName);
    } catch {
      window.sessionStorage.removeItem(SELECTED_ADDRESS_RELOAD_KEY);
    }
  }, []);

  useEffect(() => {
    const onUnlock = () => setStep2Unlocked(true);
    window.addEventListener("sw:lead-submitted", onUnlock);
    return () => window.removeEventListener("sw:lead-submitted", onUnlock);
  }, []);

  const step2Ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step2Unlocked && !scrollToResultsAfterReload) {
      window.setTimeout(() => {
        step2Ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 400);
    }
  }, [step2Unlocked, scrollToResultsAfterReload]);

  useEffect(() => {
    if (!step2Unlocked || !scrollToResultsAfterReload || !selectedAddress) return;

    window.setTimeout(() => {
      document
        .getElementById("planpal-results")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      setScrollToResultsAfterReload(false);
    }, 500);
  }, [step2Unlocked, scrollToResultsAfterReload, selectedAddress]);

  const tableRef = useRef<HTMLDivElement>(null);
  const addressBoxRef = useRef<HTMLDivElement>(null);
  const addressSectionRef = useRef<HTMLDivElement>(null);
  const addressLookupSeq = useRef(0);

  const addressCarrier = selectedAddress?.carrier
    || selectedAddress?.networkType
    || selectedAddress?.technologyType
    || null;
  const suggestedAddressForFilter = !selectedAddress && addressResults.length > 0
    ? addressResults[0]
    : null;
  const carrierFilterContext = selectedAddress
    ? { ...selectedAddress, typedAddress: addressQuery, selectedCarrier: addressCarrier }
    : suggestedAddressForFilter
    ? { ...suggestedAddressForFilter, typedAddress: addressQuery }
    : addressCarrier ?? addressQuery;
    const selectedCarrierFilter = resolveAddressCarrier(carrierFilterContext);

  // A typed address that hasn't resolved to a carrier yet — hold back the
  // unfiltered plan list until the lookup completes (or fails).
  const addressLookupPending =
    !selectedAddress &&
    !addressSearchComplete &&
    addressQuery.trim().length >= 3 &&
    !selectedCarrierFilter;

  const addressReady = !!selectedAddress;
  const addressLabel = selectedAddress
    ? selectedAddress.shortAddress || selectedAddress.name
    : null;

  const handleRequestAddress = () => {
    addressSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const input = addressSectionRef.current?.querySelector("input");
    setTimeout(() => (input as HTMLInputElement | null)?.focus(), 350);
    setStatusMsg("");
  };

  const handleBrowseWithoutAddress = () => {
    setBrowseWithoutAddress(true);
    setStatusMsg("");
  };

    const handleAddressQueryChange = (value: string) => {
    addressLookupSeq.current += 1;
    setAddressQuery(value);
    setSelectedAddress(null);
    setAddressResults([]);
    setAddressSearchComplete(false);
    setAddressOpen(false);
    setStateFilter("");
    setPostcode("");
    setSuburb("");
    setCompareIds(new Set());
    setStatusMsg("");
  };

  // Debounced address lookup against Occom address API
  useEffect(() => {
    const q = addressQuery.trim();
    const selectedLabel = selectedAddress
      ? (selectedAddress.shortAddress || selectedAddress.name || "").trim()
      : "";
        if (selectedAddress && q === selectedLabel) {
      addressLookupSeq.current += 1;
      setAddressLoading(false);
      setAddressSearchComplete(true);
      return;
    }
    if (q.length < 3) {
      addressLookupSeq.current += 1;
      setAddressResults([]);
      setAddressLoading(false);
      setAddressSearchComplete(false);
      return;
    }
    const requestId = ++addressLookupSeq.current;
    setAddressLoading(true);
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(
          "https://mozw053xnk.execute-api.ap-southeast-2.amazonaws.com/address-uat",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ address: q }),
            signal: ctrl.signal,
          }
        );
        const data = await res.json();
        if (requestId !== addressLookupSeq.current || addressQuery.trim() !== q) return;
        let list: AddressResult[] = [];
        const raw = typeof data?.body === "string" ? JSON.parse(data.body) : data?.body ?? data;
        if (Array.isArray(raw)) list = raw;
                setAddressResults(list.slice(0, 8));
        setAddressSearchComplete(true);
        setAddressOpen(true);
      } catch (err) {
        if (requestId !== addressLookupSeq.current) return;
        if ((err as { name?: string })?.name !== "AbortError") {
          setAddressResults([]);
          setAddressSearchComplete(true);
        }
      } finally {
        if (requestId === addressLookupSeq.current) {
          setAddressLoading(false);
        }
      }
    }, 280);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [addressQuery, selectedAddress]);

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (addressBoxRef.current && !addressBoxRef.current.contains(e.target as Node)) {
        setAddressOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Map an address network/technology type to compatibility rules
  const addressTech = useMemo(() => {
    const raw = (
      selectedAddress?.networkType ||
      selectedAddress?.technologyType ||
      ""
    )
      .toString()
      .toUpperCase();
    if (!raw) return null;
    // Normalise common values: FTTP, FTTN, FTTB, FTTC, HFC, FW (fixed wireless), SAT
    let token = "";
    if (raw.includes("FTTP")) token = "FTTP";
    else if (raw.includes("HFC")) token = "HFC";
    else if (raw.includes("FTTC")) token = "FTTC";
    else if (raw.includes("FTTB")) token = "FTTB";
    else if (raw.includes("FTTN")) token = "FTTN";
    else if (raw.includes("WIRELESS") || raw.includes("FW")) token = "FW";
    else if (raw.includes("SAT")) token = "SAT";
    else token = raw;
    // Max realistic speed by access tech
    const maxSpeed: Record<string, number> = {
      FTTP: 2000,
      HFC: 1000,
      FTTC: 250,
      FTTB: 100,
      FTTN: 100,
      FW: 100,
      SAT: 50,
    };
    return { token, maxSpeed: maxSpeed[token] ?? 2000 };
  }, [selectedAddress]);

  const filteredPlans = useMemo(() => {
    return allPlans.filter((p) => {
      if (!planMatchesResolvedCarrier(p, selectedCarrierFilter)) return false;
      if (stateFilter && !p.states.includes(stateFilter)) return false;
      if (postcode && p.postcodes && p.postcodes.length > 0 && !p.postcodes.includes(postcode))
        return false;
      if (addressTech) {
        const techStr = p.technology.toUpperCase();
        const techTokens = techStr.split(/[\/,\s]+/);
        const isGenericNbn = techTokens.includes("NBN");
        const isNbnAddressTech = ["FTTP", "HFC", "FTTC", "FTTB", "FTTN", "FW"].includes(addressTech.token);
        if (!techTokens.includes(addressTech.token) && !(isGenericNbn && isNbnAddressTech)) return false;
        if (p.speed > addressTech.maxSpeed) return false;
      }
      if (speedFilter && p.speed !== speedFilter) return false;
      return true;
    });
  }, [allPlans, selectedCarrierFilter, stateFilter, postcode, speedFilter, addressTech]);

  const sortedPlans = useMemo(() => {
    let list = [...filteredPlans];
    if (activeCohort) {
      list = rankPlans(list, activeCohort, subOption ?? undefined);
    } else {
      list.sort((a, b) => comparePlansBySort(sortBy, a, b));
    }
    return list;
  }, [filteredPlans, activeCohort, subOption, sortBy]);

  const recommendedIds = useMemo(() => {
    if (!activeCohort) return new Set<string>();
    return getRecommendedIds(filteredPlans, activeCohort, subOption ?? undefined);
  }, [filteredPlans, activeCohort, subOption]);

  const handleCheck = () => {
    const count = filteredPlans.length;
    window.dispatchEvent(new CustomEvent("sw:open-lead-modal"));
    if (selectedAddress) {
      const tech = selectedAddress.networkType || selectedAddress.technologyType || "";
      const carrier = selectedCarrierFilter ? ` · ${selectedCarrierFilter}` : "";
      setStatusMsg(
        t("status.availableAt", {
          n: count,
          s: count === 1 ? "" : "s",
          addr: selectedAddress.shortAddress || selectedAddress.name,
          tech: tech ? ` (${tech}${carrier})` : carrier,
        })
      );
      return;
    }
    if (!stateFilter && !postcode && !suburb) {
      setStatusMsg(t("status.startTyping"));
      return;
    }
    const parts: string[] = [];
    if (stateFilter) parts.push(stateFilter);
    if (postcode) parts.push(postcode);
    if (suburb) parts.push(suburb);
    setStatusMsg(
      t("status.availableIn", { n: count, s: count === 1 ? "" : "s", where: parts.join(", ") })
    );
  };

  const handleSelectAddress = (a: AddressResult) => {
    try {
      window.sessionStorage.setItem(SELECTED_ADDRESS_RELOAD_KEY, JSON.stringify(a));
      window.location.reload();
      return;
    } catch {
      // Fall back to in-place selection if storage or reload is unavailable.
    }

    addressLookupSeq.current += 1;
    setSelectedAddress(a);
    setAddressQuery(a.shortAddress || a.name);
        setAddressOpen(false);
    setAddressResults([]);
    setAddressSearchComplete(true);
    setCompareIds(new Set());
    if (a.stateTerritoryCode) setStateFilter(a.stateTerritoryCode);
    if (a.postcode) setPostcode(a.postcode);
    if (a.localityName) setSuburb(a.localityName);
    setStatusMsg("");
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 4) next.add(id);
      return next;
    });
  };

  const comparePlans = allPlans.filter((p) => compareIds.has(p.id));

  useEffect(() => {
    setCompareIds((prev) => {
      const validIds = new Set(allPlans.map((plan) => plan.id));
      const next = new Set(Array.from(prev).filter((id) => validIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [allPlans]);

  const handleCohortSelect = (cohort: Cohort | null) => {
    setActiveCohort(cohort);
    // Don't auto-scroll to the table — let the user explore the cohort
    // visualisation first. Scrolling happens once they pick a sub-option
    // or click "See matched plans".
  };

  const handleReset = () => {
    setActiveCohort(null);
    setSubOption(null);
  };

  const handleSortChange = (key: SortKey) => {
    setActiveCohort(null);
    setSubOption(null);
    setSortBy(key);
  };

  // Get badge text for recommended plans (top plan gets primary badge, others get secondary)
  const getBadgeText = (planId: string): string | null => {
    if (!activeCohort || !recommendedIds.has(planId)) return null;
    const config = cohortConfig[activeCohort];
    const recArray = Array.from(recommendedIds);
    const idx = recArray.indexOf(planId);
    if (idx === 0) return config.badgeLabel;
    if (idx < config.secondaryBadges.length + 1) return config.secondaryBadges[idx - 1];
    return config.badgeLabel;
  };

  return (
    <section id="planpal-compare-section" data-carrier-filter={selectedCarrierFilter ?? ""}>
      <div className="pp-wrap">
        <div className="pp-heading">
          <span className="pp-step-eyebrow">{t("step1.eyebrow")}</span>
          <h2>{t("step1.title")}</h2>
          <p>{t("step1.body")}</p>
        </div>

        <div className="pp-filter-card" ref={addressSectionRef}>
          <div className="pp-field pp-field-address" ref={addressBoxRef}>
            <label>{t("step1.address.label")}</label>
            <div className="pp-address-input-wrap" style={{ position: "relative" }}>
              <input
                type="text"
                placeholder={t("step1.address.placeholder")}
                value={addressQuery}
                onChange={(e) => handleAddressQueryChange(e.target.value)}
                onFocus={() => addressResults.length > 0 && setAddressOpen(true)}
                autoComplete="off"
              />
              {addressLoading && (
                <span
                  style={{
                    position: "absolute",
                    right: 14,
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontSize: 12,
                    color: "hsl(213 18% 52%)",
                  }}
                >
                  {t("step1.searching")}
                </span>
              )}
              {addressOpen && addressResults.length > 0 && (
                <ul
                  className="pp-address-suggestions"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 4px)",
                    left: 0,
                    right: 0,
                    background: "#fff",
                    border: "1px solid hsl(214 22% 88%)",
                    borderRadius: 10,
                    boxShadow: "0 12px 30px -12px hsl(210 30% 15% / 0.18)",
                    zIndex: 50,
                    maxHeight: 280,
                    overflowY: "auto",
                    padding: 4,
                    margin: 0,
                    listStyle: "none",
                  }}
                >
                  {addressResults.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectAddress(a)}
                        style={{
                          width: "100%",
                          textAlign: "left",
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "none",
                          background: "transparent",
                          cursor: "pointer",
                          fontSize: 14,
                          color: "hsl(210 60% 17%)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                        }}
                        onMouseEnter={(e) =>
                          ((e.currentTarget as HTMLButtonElement).style.background =
                            "hsl(155 50% 95%)")
                        }
                        onMouseLeave={(e) =>
                          ((e.currentTarget as HTMLButtonElement).style.background = "transparent")
                        }
                      >
                        <span style={{ fontWeight: 500 }}>{a.shortAddress || a.name}</span>
                        <span style={{ fontSize: 12, color: "hsl(213 18% 52%)" }}>
                          {a.localityName || ""}
                          {a.stateTerritoryCode ? ` ${a.stateTerritoryCode}` : ""}
                          {a.postcode ? ` ${a.postcode}` : ""}
                          {a.networkType ? ` · ${a.networkType}` : ""}
                          {a.carrier ? ` · ${a.carrier}` : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="pp-filter-grid">
            <div className="pp-field">
              <label>{t("step1.state")}</label>
              <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                <option value="">{t("step1.state.placeholder")}</option>
                {STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="pp-field">
              <label>{t("step1.postcode")}</label>
              <input
                type="text"
                placeholder={t("step1.postcode.ph")}
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
              />
            </div>
            <div className="pp-field">
              <label>{t("step1.suburb")}</label>
              <input
                type="text"
                placeholder={t("step1.suburb.ph")}
                value={suburb}
                onChange={(e) => setSuburb(e.target.value)}
              />
            </div>
            <button className="pp-check-btn" onClick={handleCheck}>
              {t("step1.check")}
            </button>
          </div>
          <p className="pp-helper">{t("step1.helper")}</p>
          {statusMsg && <p className="pp-status show">{statusMsg}</p>}
        </div>

        {step2Unlocked && <div ref={step2Ref} />}
        {step2Unlocked && (
        <>
        <SmartPlanFinder
          activeCohort={activeCohort}
          subOption={subOption}
          onSelectCohort={handleCohortSelect}
          onSelectSubOption={setSubOption}
          addressReady={addressReady}
          addressLabel={addressLabel}
          onRequestAddress={handleRequestAddress}
          onBrowseWithoutAddress={handleBrowseWithoutAddress}
          browseWithoutAddress={browseWithoutAddress}
        />

        <AnimatePresence>
          {activeCohort && (
            <motion.div
              className="pp-rec-header"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <span className="pp-rec-label">
                {t("res.recFor", { cohort: t(cohortLabelKey[activeCohort]) })}
                {addressLabel ? t("res.recNear", { addr: addressLabel }) : ""}
              </span>
              <button className="pp-rec-reset" onClick={handleReset}>
                <RotateCcw size={14} />
                {t("res.reset")}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pp-results-heading" id="planpal-results">
          <h3>
            {addressReady
              ? t("res.titleAddr", { addr: addressLabel })
              : browseWithoutAddress
              ? t("res.titleNational")
              : t("res.titleArea")}
          </h3>
          <p>
            {activeCohort
              ? t("res.subSorted", { cohort: t(cohortLabelKey[activeCohort]) })
              : t("res.subDefault")}
          </p>
        </div>

        <div className="pp-toolbar">
          <div className="pp-chips">
            {SPEED_FILTERS.map((s) => (
              <button
                type="button"
                key={s}
                className={`pp-chip ${speedFilter === s ? "active" : ""}`}
                onClick={() => setSpeedFilter(s)}
              >
                {s === 0 ? t("res.all") : `${s} Mbps`}
              </button>
            ))}
          </div>
          <div className="pp-sort">
            <span>{t("res.sort")}</span>
            {(["price", "speed", "rating"] as const).map((key) => (
              <button
                type="button"
                key={key}
                className={`pp-sort-btn ${!activeCohort && sortBy === key ? "active" : ""}`}
                onClick={() => handleSortChange(key)}
              >
                {t(`sort.${key}` as TKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="pp-table-wrap" ref={tableRef}>
          <table>
            <thead>
              <tr>
                <th>{t("tbl.provider")}</th>
                <th>{t("tbl.plan")}</th>
                <th>{t("tbl.speed")}</th>
                <th>{t("tbl.price")}</th>
                <th>{t("tbl.rating")}</th>
                <th>{t("tbl.activate")}</th>
                <th>{t("tbl.compare")}</th>
              </tr>
            </thead>
            <tbody>
              {plansLoading && (
                <tr>
                  <td colSpan={7} className="pp-empty-cell">
                    {t("tbl.loading")}
                  </td>
                </tr>
              )}
              {!plansLoading && plansError && (
                <tr>
                  <td colSpan={7} className="pp-empty-cell">
                    {t("tbl.apiError")}
                  </td>
                </tr>
              )}
                            {!plansLoading && !plansError && addressLookupPending && (
                <tr>
                  <td colSpan={7} className="pp-empty-cell">
                    {t("tbl.checkingAddress")}
                  </td>
                </tr>
              )}
              {!plansLoading && !plansError && !addressLookupPending && sortedPlans.length === 0 && (
                <tr>
                  <td colSpan={7} className="pp-empty-cell">
                    {t("tbl.empty")}
                  </td>
                </tr>
              )}
              {!plansLoading && !plansError && !addressLookupPending && sortedPlans.map((plan) => {
                const isRec = recommendedIds.has(plan.id);
                const badge = getBadgeText(plan.id);
                const displayPrice = getDisplayPrice(plan);
                return (
                  <tr
                    key={plan.id}
                    className={`${isRec ? "pp-row-recommended" : ""} ${plan.isOccom ? "pp-row-occom" : ""}`}
                  >
                    <td>
                      <div className="pp-plan">
                        <strong>{plan.provider}</strong>
                        {plan.technology && (
                          <span className="pp-badge">{plan.technology}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="pp-plan-cell">
                        {plan.planName}
                        {badge && (
                          <span className="pp-rec-badge">{badge}</span>
                        )}
                      </div>
                    </td>
                    <td>{plan.speed} Mbps</td>
                    <td className="pp-price">
                      {plan.promoPrice ? (
                        <span className="pp-price-wrap">
                          <span className="pp-price-promo">${plan.promoPrice}/mo</span>
                          <span className="pp-price-original">${plan.price}/mo</span>
                        </span>
                      ) : (
                        `$${plan.price}/mo`
                      )}
                    </td>
                    <td>
                      <div className="pp-rating">
                        <span
                          className="pp-stars"
                          style={{ "--fill": starsStyle(plan.rating) } as React.CSSProperties}
                        >
                          ★★★★★
                        </span>
                        <span>{plan.rating}</span>
                      </div>
                      <div className="pp-rating-count">{plan.ratingCount.toLocaleString()} reviews</div>
                    </td>
                    <td>
                      <a
                        className={`pp-activate-btn ${plan.isOccom ? "pp-activate-occom" : ""}`}
                       href={getPlanUrl(plan, selectedAddress ?? addressCarrier)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("tbl.activate")}
                      </a>
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        className="pp-compare-box"
                        checked={compareIds.has(plan.id)}
                        onChange={() => toggleCompare(plan.id)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className={`pp-compare-bar ${compareIds.size > 0 ? "show" : ""}`}>
          <div>
            <strong>{t("cmp.selected")}</strong>
            <div className="pp-compare-list">
              {comparePlans.map((p) => (
                <span key={p.id} className="pp-mini-pill">
                  {p.provider} — {p.planName}
                </span>
              ))}
            </div>
          </div>
          <div className="pp-compare-actions">
            <button
              className="pp-btn pp-btn-secondary"
              onClick={() => setCompareIds(new Set())}
            >
              {t("cmp.clear")}
            </button>
            <button
              className="pp-btn pp-btn-primary"
              onClick={() => setModalOpen(true)}
            >
              {t("cmp.now")}
            </button>
          </div>
        </div>
        </>
        )}
      </div>

      <div
        className={`pp-modal-backdrop ${modalOpen ? "show" : ""}`}
        onClick={() => setModalOpen(false)}
      >
        <div className="pp-modal" onClick={(e) => e.stopPropagation()}>
          <div className="pp-modal-head">
            <h3>{t("cmp.modalTitle")}</h3>
            <button className="pp-close" onClick={() => setModalOpen(false)}>
              ×
            </button>
          </div>
          {comparePlans.length > 0 && (
            <table className="pp-compare-table">
              <thead>
                <tr>
                  <th>{t("cmp.feature")}</th>
                  {comparePlans.map((p) => (
                    <th key={p.id}>{p.provider}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>{t("tbl.plan")}</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.planName}</td>)}
                </tr>
                <tr>
                  <td><strong>{t("tbl.speed")}</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.speed} Mbps</td>)}
                </tr>
                <tr>
                  <td><strong>{t("tbl.price")}</strong></td>
                  {comparePlans.map((p) => (
                    <td key={p.id}>
                      {p.promoPrice
                        ? <><strong>${p.promoPrice}/mo</strong> <span style={{ textDecoration: "line-through", opacity: 0.5 }}>${p.price}/mo</span></>
                        : `$${p.price}/mo`
                      }
                    </td>
                  ))}
                </tr>
                <tr>
                  <td><strong>{t("cmp.tech")}</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.technology}</td>)}
                </tr>
                <tr>
                  <td><strong>{t("tbl.rating")}</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.rating} ★ ({p.ratingCount.toLocaleString()})</td>)}
                </tr>
                <tr>
                  <td><strong>{t("tbl.activate")}</strong></td>
                  {comparePlans.map((p) => (
                    <td key={p.id}>
                      <a
                        className={`pp-activate-btn ${p.isOccom ? "pp-activate-occom" : ""}`}
                       href={getPlanUrl(p, selectedAddress ?? addressCarrier)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("tbl.activate")}
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
