import { motion, AnimatePresence } from "framer-motion";
import { Gamepad2, Monitor, Tv, BookOpen, MapPin, Lock, Sparkles, ArrowRight } from "lucide-react";
import { Cohort, cohortConfig, SubOption } from "@/data/plans";
import PingRadar from "./sidewave/PingRadar";
import UptimeMeter from "./sidewave/UptimeMeter";
import BitrateScope from "./sidewave/BitrateScope";
import MeshNetwork from "./sidewave/MeshNetwork";

interface SmartPlanFinderProps {
  activeCohort: Cohort | null;
  subOption: SubOption | null;
  onSelectCohort: (cohort: Cohort | null) => void;
  onSelectSubOption: (sub: SubOption | null) => void;
  addressReady: boolean;
  addressLabel?: string | null;
  onRequestAddress: () => void;
  onBrowseWithoutAddress: () => void;
  browseWithoutAddress: boolean;
}

const cohortIcons: Record<Cohort, React.ReactNode> = {
  gaming: <Gamepad2 size={28} strokeWidth={1.8} />,
  wfh: <Monitor size={28} strokeWidth={1.8} />,
  streaming: <Tv size={28} strokeWidth={1.8} />,
  study: <BookOpen size={28} strokeWidth={1.8} />,
};

type Stat = { label: string; value: string };

function renderFlourish(cohort: Cohort) {
  switch (cohort) {
    case "gaming":
      return <PingRadar size={240} />;
    case "wfh":
      return <UptimeMeter width={420} height={220} />;
    case "streaming":
      return <BitrateScope width={420} height={220} />;
    case "study":
      return <MeshNetwork width={420} height={240} />;
  }
}

const cohortFlourish: Record<Cohort, {
  caption: string;
  headline: string;
  variants: Record<string, { headline: string; stats: Stat[]; tag: string }>;
}> = {
  gaming: {
    caption: "Live ping radar",
    headline: "Sydney edge servers · 6 nodes online",
    variants: {
      casual: {
        tag: "Casual sessions",
        headline: "Smooth co-op & weekend ranked",
        stats: [
          { label: "Target ping", value: "< 25 ms" },
          { label: "Speed needed", value: "100 Mbps" },
          { label: "Jitter", value: "stable" },
        ],
      },
      competitive: {
        tag: "Competitive play",
        headline: "Tournament-grade ping & jitter",
        stats: [
          { label: "Target ping", value: "< 8 ms" },
          { label: "Speed needed", value: "250–1000 Mbps" },
          { label: "Packet loss", value: "0.0%" },
        ],
      },
    },
  },
  wfh: {
    caption: "Uptime & latency monitor",
    headline: "99.97% uptime · 14 ms avg latency",
    variants: {
      light: {
        tag: "Email & docs",
        headline: "Calls, docs and a bit of streaming",
        stats: [
          { label: "Speed needed", value: "50–100 Mbps" },
          { label: "Upload", value: "20 Mbps" },
          { label: "Uptime", value: "99.9%" },
        ],
      },
      heavy: {
        tag: "Video calls all day",
        headline: "Zoom-grade reliability, large uploads",
        stats: [
          { label: "Speed needed", value: "250+ Mbps" },
          { label: "Upload", value: "40+ Mbps" },
          { label: "Uptime", value: "99.97%" },
        ],
      },
    },
  },
  streaming: {
    caption: "Bitrate & buffer health",
    headline: "4K HDR · 25 Mbps stable",
    variants: {
      hd: {
        tag: "HD streaming",
        headline: "Netflix, Stan, Kayo in HD",
        stats: [
          { label: "Per stream", value: "5 Mbps" },
          { label: "Plan", value: "50 Mbps" },
          { label: "Buffer", value: "instant" },
        ],
      },
      "4k": {
        tag: "4K · multi-room",
        headline: "4K HDR across the household",
        stats: [
          { label: "Per stream", value: "25 Mbps" },
          { label: "Plan", value: "100–250 Mbps" },
          { label: "Buffer", value: "instant" },
        ],
      },
    },
  },
  study: {
    caption: "Whole-home mesh",
    headline: "6 devices online · steady",
    variants: {
      "1-2": {
        tag: "Studio / couple",
        headline: "1–2 devices, light streaming",
        stats: [
          { label: "Speed needed", value: "50 Mbps" },
          { label: "Devices", value: "1–2" },
          { label: "Setup", value: "single AP" },
        ],
      },
      "3+": {
        tag: "Family of 3+",
        headline: "Lots of devices, peak-hour proof",
        stats: [
          { label: "Speed needed", value: "100–250 Mbps" },
          { label: "Devices", value: "6–12" },
          { label: "Setup", value: "mesh-ready" },
        ],
      },
    },
  },
};

export default function SmartPlanFinder({
  activeCohort,
  subOption,
  onSelectCohort,
  onSelectSubOption,
  addressReady,
  addressLabel,
  onRequestAddress,
  onBrowseWithoutAddress,
  browseWithoutAddress,
}: SmartPlanFinderProps) {
  const cohorts = Object.entries(cohortConfig) as [Cohort, typeof cohortConfig[Cohort]][];
  const unlocked = addressReady || browseWithoutAddress;

  const handleCohortClick = (cohort: Cohort) => {
    if (!unlocked) {
      onRequestAddress();
      return;
    }
    if (activeCohort === cohort) {
      onSelectCohort(null);
      onSelectSubOption(null);
    } else {
      onSelectCohort(cohort);
      onSelectSubOption(null);
    }
  };

  const handleSubClick = (sub: SubOption) => {
    const next = subOption === sub ? null : sub;
    onSelectSubOption(next);
    if (next) {
      // Smoothly reveal the matched plans after a beat — gives the
      // visualisation a moment to update before the page moves.
      window.setTimeout(() => {
        document
          .getElementById("planpal-results")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 480);
    }
  };

  const activeConfig = activeCohort ? cohortConfig[activeCohort] : null;
  const flourish = activeCohort ? cohortFlourish[activeCohort] : null;
  const variantKey = subOption ?? (activeConfig?.subOptions[0]?.value as string | undefined);
  const activeVariant =
    flourish && variantKey ? flourish.variants[variantKey] : undefined;

  return (
    <div className="pp-smart-finder">
      <div className="pp-smart-heading">
        <span className="pp-smart-eyebrow">Step 2 · Smart Plan Finder</span>
        <h2>How do you use the internet most?</h2>
        <p>
          {addressReady
            ? `We'll match recommendations to plans available at ${addressLabel ?? "your address"}.`
            : browseWithoutAddress
            ? "Browsing all plans nationally. Add an address anytime for accurate availability."
            : "Pick a use case below — we'll prompt you for an address so results stay accurate."}
        </p>
      </div>

      {!unlocked && (
        <motion.div
          className="pp-finder-locked-banner"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <MapPin size={16} />
          <span>Add your address above to unlock personalised recommendations.</span>
          <button type="button" className="pp-link-btn" onClick={onBrowseWithoutAddress}>
            Or browse all plans
          </button>
        </motion.div>
      )}

      <div className={`pp-cohort-grid ${!unlocked ? "is-locked" : ""}`}>
        {cohorts.map(([key, config]) => (
          <motion.button
            key={key}
            type="button"
            className={`pp-cohort-card ${activeCohort === key ? "active" : ""} ${
              !unlocked ? "locked" : ""
            }`}
            onClick={() => handleCohortClick(key)}
            whileHover={unlocked ? { y: -4 } : undefined}
            whileTap={unlocked ? { scale: 0.97 } : undefined}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            aria-disabled={!unlocked}
            title={!unlocked ? "Add your address to enable" : undefined}
          >
            {!unlocked && (
              <span className="pp-cohort-lock" aria-hidden="true">
                <Lock size={12} />
              </span>
            )}
            <span className="pp-cohort-icon">{cohortIcons[key]}</span>
            <span className="pp-cohort-label">{config.label}</span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeConfig && unlocked && (
          <motion.div
            key={activeCohort}
            className="pp-cohort-detail"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <div className="sw-cohort-stage">
              <div className="sw-cohort-visual">
                <div className="sw-cohort-visual-frame">
                  {activeCohort && renderFlourish(activeCohort)}
                  <div className="sw-cohort-visual-glow" aria-hidden="true" />
                </div>
                <div className="sw-cohort-meta">
                  <span className="sw-cohort-caption">
                    <Sparkles size={12} /> {flourish?.caption}
                  </span>
                  <strong>{flourish?.headline}</strong>
                </div>
              </div>
              <div className="sw-cohort-text">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={variantKey ?? "intro"}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
                  >
                    {activeVariant && (
                      <span className="sw-variant-tag">{activeVariant.tag}</span>
                    )}
                    <h4 className="sw-variant-headline">
                      {activeVariant?.headline ?? activeConfig.description}
                    </h4>
                    {activeVariant && (
                      <ul className="sw-stat-grid">
                        {activeVariant.stats.map((s) => (
                          <li key={s.label}>
                            <span>{s.label}</span>
                            <strong>{s.value}</strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="pp-sub-question sw-sub-question">
                  <span className="pp-sub-label">{activeConfig.subQuestion}</span>
                  <div className="pp-sub-options">
                    {activeConfig.subOptions.map((opt) => (
                      <button
                        key={opt.value}
                        className={`pp-sub-btn ${subOption === opt.value ? "active" : ""}`}
                        onClick={() => handleSubClick(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="sw-jump-link"
                  onClick={() =>
                    document
                      .getElementById("planpal-results")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                >
                  See matched plans <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
