import { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw } from "lucide-react";
import {
  Plan,
  plans as allPlans,
  Cohort,
  SubOption,
  cohortConfig,
  rankPlans,
  getRecommendedIds,
  getDisplayPrice,
} from "@/data/plans";
import SmartPlanFinder from "./SmartPlanFinder";

const SPEED_FILTERS = [0, 25, 50, 100, 250, 500, 750, 1000];
const STATES = ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"];

function starsStyle(rating: number): string {
  return `${(rating / 5) * 100}%`;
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
}

export default function PlanCompareSection() {
  const [activeCohort, setActiveCohort] = useState<Cohort | null>(null);
  const [subOption, setSubOption] = useState<SubOption | null>(null);
  const [stateFilter, setStateFilter] = useState("");
  const [postcode, setPostcode] = useState("");
  const [suburb, setSuburb] = useState("");
  const [addressQuery, setAddressQuery] = useState("");
  const [addressResults, setAddressResults] = useState<AddressResult[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<AddressResult | null>(null);
  const [speedFilter, setSpeedFilter] = useState(0);
  const [sortBy, setSortBy] = useState<"price" | "speed" | "rating">("price");
  const [statusMsg, setStatusMsg] = useState("");
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);

  const [browseWithoutAddress, setBrowseWithoutAddress] = useState(false);

  const tableRef = useRef<HTMLDivElement>(null);
  const addressBoxRef = useRef<HTMLDivElement>(null);
  const addressSectionRef = useRef<HTMLDivElement>(null);

  const addressReady = !!selectedAddress;
  const addressLabel = selectedAddress
    ? selectedAddress.shortAddress || selectedAddress.name
    : null;

  const handleRequestAddress = () => {
    addressSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const input = addressSectionRef.current?.querySelector("input");
    setTimeout(() => (input as HTMLInputElement | null)?.focus(), 350);
    setStatusMsg("Add your address so we can match plans actually available to you.");
  };

  const handleBrowseWithoutAddress = () => {
    setBrowseWithoutAddress(true);
    setStatusMsg("Browsing all plans nationally. Add an address anytime for accurate availability.");
  };

  // Debounced address lookup against Occom address API
  useEffect(() => {
    const q = addressQuery.trim();
    if (q.length < 3) {
      setAddressResults([]);
      setAddressLoading(false);
      return;
    }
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
        let list: AddressResult[] = [];
        const raw = typeof data?.body === "string" ? JSON.parse(data.body) : data?.body ?? data;
        if (Array.isArray(raw)) list = raw;
        setAddressResults(list.slice(0, 8));
        setAddressOpen(true);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setAddressResults([]);
        }
      } finally {
        setAddressLoading(false);
      }
    }, 280);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [addressQuery]);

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
      if (stateFilter && !p.states.includes(stateFilter)) return false;
      if (postcode && p.postcodes && p.postcodes.length > 0 && !p.postcodes.includes(postcode))
        return false;
      if (addressTech) {
        const techStr = p.technology.toUpperCase();
        // Plan must list this access tech (or be tech-agnostic FTTP-only on an FTTP line)
        if (!techStr.split(/[\/,\s]+/).includes(addressTech.token)) return false;
        if (p.speed > addressTech.maxSpeed) return false;
      }
      if (speedFilter && p.speed !== speedFilter) return false;
      return true;
    });
  }, [stateFilter, postcode, speedFilter, addressTech]);

  const sortedPlans = useMemo(() => {
    let list = [...filteredPlans];
    if (activeCohort) {
      list = rankPlans(list, activeCohort, subOption ?? undefined);
    } else {
      list.sort((a, b) => {
        if (sortBy === "price") return getDisplayPrice(a) - getDisplayPrice(b);
        if (sortBy === "speed") return b.speed - a.speed;
        return b.rating - a.rating;
      });
    }
    return list;
  }, [filteredPlans, activeCohort, subOption, sortBy]);

  const recommendedIds = useMemo(() => {
    if (!activeCohort) return new Set<string>();
    return getRecommendedIds(filteredPlans, activeCohort, subOption ?? undefined);
  }, [filteredPlans, activeCohort, subOption]);

  const handleCheck = () => {
    const count = filteredPlans.length;
    if (selectedAddress) {
      const tech = selectedAddress.networkType || selectedAddress.technologyType || "";
      const carrier = selectedAddress.carrier ? ` · ${selectedAddress.carrier}` : "";
      setStatusMsg(
        `${count} plan${count === 1 ? "" : "s"} available at ${
          selectedAddress.shortAddress || selectedAddress.name
        }${tech ? ` (${tech}${carrier})` : carrier}.`
      );
      return;
    }
    if (!stateFilter && !postcode && !suburb) {
      setStatusMsg("Start typing your address above for the most accurate results.");
      return;
    }
    const parts: string[] = [];
    if (stateFilter) parts.push(stateFilter);
    if (postcode) parts.push(postcode);
    if (suburb) parts.push(suburb);
    setStatusMsg(`${count} plan${count === 1 ? "" : "s"} available in ${parts.join(", ")}.`);
  };

  const handleSelectAddress = (a: AddressResult) => {
    setSelectedAddress(a);
    setAddressQuery(a.shortAddress || a.name);
    setAddressOpen(false);
    if (a.stateTerritoryCode) setStateFilter(a.stateTerritoryCode);
    if (a.postcode) setPostcode(a.postcode);
    if (a.localityName) setSuburb(a.localityName);
    const tech = a.networkType || a.technologyType || "";
    const carrier = a.carrier ? ` · ${a.carrier}` : "";
    setStatusMsg(
      `Confirmed: ${a.shortAddress || a.name}${tech ? ` (${tech}${carrier})` : carrier}.`
    );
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
    <section id="planpal-compare-section">
      <div className="pp-wrap">
        <div className="pp-heading">
          <span className="pp-step-eyebrow">Step 1 · Your address</span>
          <h2>Compare plans available at your home</h2>
          <p>Enter your address first so we only show offers that can actually be installed for you.</p>
        </div>

        <div className="pp-filter-card" ref={addressSectionRef}>
          <div className="pp-field pp-field-address" ref={addressBoxRef}>
            <label>Your address</label>
            <div className="pp-address-input-wrap" style={{ position: "relative" }}>
              <input
                type="text"
                placeholder="Start typing your street address, suburb or postcode…"
                value={addressQuery}
                onChange={(e) => {
                  setAddressQuery(e.target.value);
                  setSelectedAddress(null);
                }}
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
                  Searching…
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
              <label>State</label>
              <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                <option value="">Select state</option>
                {STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="pp-field">
              <label>Postcode</label>
              <input
                type="text"
                placeholder="e.g. 2000"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
              />
            </div>
            <div className="pp-field">
              <label>Suburb</label>
              <input
                type="text"
                placeholder="e.g. Sydney"
                value={suburb}
                onChange={(e) => setSuburb(e.target.value)}
              />
            </div>
            <button className="pp-check-btn" onClick={handleCheck}>
              📍 Check Availability
            </button>
          </div>
          <p className="pp-helper">
            For maximum accuracy, search your address above. State/postcode/suburb act as a fallback.
          </p>
          {statusMsg && <p className="pp-status show">{statusMsg}</p>}
        </div>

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
                ✦ Recommended plans for {cohortConfig[activeCohort].label}
                {addressLabel ? ` near ${addressLabel}` : ""}
              </span>
              <button className="pp-rec-reset" onClick={handleReset}>
                <RotateCcw size={14} />
                Reset recommendations
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pp-results-heading" id="planpal-results">
          <h3>
            {addressReady
              ? `Plans available at ${addressLabel}`
              : browseWithoutAddress
              ? "All plans (national view)"
              : "Plans in your area"}
          </h3>
          <p>
            {activeCohort
              ? `Sorted for ${cohortConfig[activeCohort].label.toLowerCase()} use.`
              : "Sort by price, speed or rating."}
          </p>
        </div>

        <div className="pp-toolbar">
          <div className="pp-chips">
            {SPEED_FILTERS.map((s) => (
              <button
                key={s}
                className={`pp-chip ${speedFilter === s ? "active" : ""}`}
                onClick={() => setSpeedFilter(s)}
              >
                {s === 0 ? "All" : `${s} Mbps`}
              </button>
            ))}
          </div>
          <div className="pp-sort">
            <span>Sort:</span>
            {(["price", "speed", "rating"] as const).map((key) => (
              <button
                key={key}
                className={`pp-sort-btn ${!activeCohort && sortBy === key ? "active" : ""}`}
                onClick={() => { setSortBy(key); setActiveCohort(null); setSubOption(null); }}
              >
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="pp-table-wrap" ref={tableRef}>
          <table>
            <thead>
              <tr>
                <th>Provider</th>
                <th>Plan</th>
                <th>Speed</th>
                <th>Price</th>
                <th>Google Rating</th>
                <th>Compare</th>
              </tr>
            </thead>
            <tbody>
              {sortedPlans.length === 0 && (
                <tr>
                  <td colSpan={6} className="pp-empty-cell">
                    No plans match your current filters.
                  </td>
                </tr>
              )}
              {sortedPlans.map((plan) => {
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
            <strong>Selected for comparison</strong>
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
              Clear
            </button>
            <button
              className="pp-btn pp-btn-primary"
              onClick={() => setModalOpen(true)}
            >
              Compare now
            </button>
          </div>
        </div>
      </div>

      <div
        className={`pp-modal-backdrop ${modalOpen ? "show" : ""}`}
        onClick={() => setModalOpen(false)}
      >
        <div className="pp-modal" onClick={(e) => e.stopPropagation()}>
          <div className="pp-modal-head">
            <h3>Plan comparison</h3>
            <button className="pp-close" onClick={() => setModalOpen(false)}>
              ×
            </button>
          </div>
          {comparePlans.length > 0 && (
            <table className="pp-compare-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  {comparePlans.map((p) => (
                    <th key={p.id}>{p.provider}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Plan</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.planName}</td>)}
                </tr>
                <tr>
                  <td><strong>Speed</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.speed} Mbps</td>)}
                </tr>
                <tr>
                  <td><strong>Price</strong></td>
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
                  <td><strong>Technology</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.technology}</td>)}
                </tr>
                <tr>
                  <td><strong>Rating</strong></td>
                  {comparePlans.map((p) => <td key={p.id}>{p.rating} ★ ({p.ratingCount.toLocaleString()})</td>)}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
