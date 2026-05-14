import { motion, AnimatePresence } from "framer-motion";
import { Gamepad2, Monitor, Tv, BookOpen, MapPin, Lock, Sparkles, ArrowRight } from "lucide-react";
import { Cohort, cohortConfig, SubOption } from "@/data/plans";
import PingRadar from "./sidewave/PingRadar";
import UptimeMeter from "./sidewave/UptimeMeter";
import BitrateScope from "./sidewave/BitrateScope";
import MeshNetwork from "./sidewave/MeshNetwork";
import { useT } from "@/i18n/LanguageContext";
import { TKey } from "@/i18n/translations";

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

type Stat = { labelKey: TKey; valueKey?: TKey; value?: string };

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
  captionKey: TKey;
  headlineKey: TKey;
  variants: Record<string, { headlineKey: TKey; stats: Stat[]; tagKey: TKey }>;
}> = {
  gaming: {
    captionKey: "fl.gaming.caption",
    headlineKey: "fl.gaming.headline",
    variants: {
      casual: {
        tagKey: "fl.gaming.casual.tag",
        headlineKey: "fl.gaming.casual.headline",
        stats: [
          { labelKey: "stat.targetPing", value: "< 25 ms" },
          { labelKey: "stat.speedNeeded", value: "100 Mbps" },
          { labelKey: "stat.jitter", valueKey: "stat.stable" },
        ],
      },
      competitive: {
        tagKey: "fl.gaming.competitive.tag",
        headlineKey: "fl.gaming.competitive.headline",
        stats: [
          { labelKey: "stat.targetPing", value: "< 8 ms" },
          { labelKey: "stat.speedNeeded", value: "250–1000 Mbps" },
          { labelKey: "stat.packetLoss", value: "0.0%" },
        ],
      },
    },
  },
  wfh: {
    captionKey: "fl.wfh.caption",
    headlineKey: "fl.wfh.headline",
    variants: {
      solo: {
        tagKey: "fl.wfh.light.tag",
        headlineKey: "fl.wfh.light.headline",
        stats: [
          { labelKey: "stat.speedNeeded", value: "50–100 Mbps" },
          { labelKey: "stat.upload", value: "20 Mbps" },
          { labelKey: "stat.uptime", value: "99.9%" },
        ],
      },
      household: {
        tagKey: "fl.wfh.heavy.tag",
        headlineKey: "fl.wfh.heavy.headline",
        stats: [
          { labelKey: "stat.speedNeeded", value: "250+ Mbps" },
          { labelKey: "stat.upload", value: "40+ Mbps" },
          { labelKey: "stat.uptime", value: "99.97%" },
        ],
      },
    },
  },
  streaming: {
    captionKey: "fl.streaming.caption",
    headlineKey: "fl.streaming.headline",
    variants: {
      one: {
        tagKey: "fl.streaming.hd.tag",
        headlineKey: "fl.streaming.hd.headline",
        stats: [
          { labelKey: "stat.perStream", value: "5 Mbps" },
          { labelKey: "stat.plan", value: "50 Mbps" },
          { labelKey: "stat.buffer", valueKey: "stat.instant" },
        ],
      },
      multiple: {
        tagKey: "fl.streaming.4k.tag",
        headlineKey: "fl.streaming.4k.headline",
        stats: [
          { labelKey: "stat.perStream", value: "25 Mbps" },
          { labelKey: "stat.plan", value: "100–250 Mbps" },
          { labelKey: "stat.buffer", valueKey: "stat.instant" },
        ],
      },
    },
  },
  study: {
    captionKey: "fl.study.caption",
    headlineKey: "fl.study.headline",
    variants: {
      basic: {
        tagKey: "fl.study.12.tag",
        headlineKey: "fl.study.12.headline",
        stats: [
          { labelKey: "stat.speedNeeded", value: "50 Mbps" },
          { labelKey: "stat.devices", value: "1–2" },
          { labelKey: "stat.setup", valueKey: "stat.singleAP" },
        ],
      },
      heavy: {
        tagKey: "fl.study.3.tag",
        headlineKey: "fl.study.3.headline",
        stats: [
          { labelKey: "stat.speedNeeded", value: "100–250 Mbps" },
          { labelKey: "stat.devices", value: "6–12" },
          { labelKey: "stat.setup", valueKey: "stat.meshReady" },
        ],
      },
    },
  },
};

const cohortLabelKey: Record<Cohort, TKey> = {
  gaming: "cohort.gaming",
  wfh: "cohort.wfh",
  streaming: "cohort.streaming",
  study: "cohort.study",
};

const subQuestionKey: Record<Cohort, TKey> = {
  gaming: "sub.gaming.q",
  wfh: "sub.wfh.q",
  streaming: "sub.streaming.q",
  study: "sub.study.q",
};

const subOptionLabelKey: Record<Cohort, Record<string, TKey>> = {
  gaming: { casual: "sub.gaming.casual", competitive: "sub.gaming.competitive" },
  wfh: { solo: "sub.wfh.solo", household: "sub.wfh.household" },
  streaming: { one: "sub.streaming.one", multiple: "sub.streaming.multiple" },
  study: { basic: "sub.study.basic", heavy: "sub.study.heavy" },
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
  const { t } = useT();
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
        <span className="pp-smart-eyebrow">{t("step2.eyebrow")}</span>
        <h2>{t("step2.title")}</h2>
        <p>
          {addressReady
            ? t("step2.body.ready", { addr: addressLabel ?? "" })
            : browseWithoutAddress
            ? t("step2.body.browse")
            : t("step2.body.locked")}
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
          <span>{t("step2.locked.banner")}</span>
          <button type="button" className="pp-link-btn" onClick={onBrowseWithoutAddress}>
            {t("step2.locked.browse")}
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
            <span className="pp-cohort-label">{t(cohortLabelKey[key])}</span>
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
                    <Sparkles size={12} /> {flourish ? t(flourish.captionKey) : ""}
                  </span>
                  <strong>{flourish ? t(flourish.headlineKey) : ""}</strong>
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
                      <span className="sw-variant-tag">{t(activeVariant.tagKey)}</span>
                    )}
                    <h4 className="sw-variant-headline">
                      {activeVariant ? t(activeVariant.headlineKey) : activeConfig.description}
                    </h4>
                    {activeVariant && (
                      <ul className="sw-stat-grid">
                        {activeVariant.stats.map((s) => (
                          <li key={s.labelKey}>
                            <span>{t(s.labelKey)}</span>
                            <strong>{s.valueKey ? t(s.valueKey) : s.value}</strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="pp-sub-question sw-sub-question">
                  <span className="pp-sub-label">{activeCohort && t(subQuestionKey[activeCohort])}</span>
                  <div className="pp-sub-options">
                    {activeConfig.subOptions.map((opt) => (
                      <button
                        key={opt.value}
                        className={`pp-sub-btn ${subOption === opt.value ? "active" : ""}`}
                        onClick={() => handleSubClick(opt.value)}
                      >
                        {activeCohort
                          ? t(subOptionLabelKey[activeCohort][opt.value] ?? ("cohort.gaming" as TKey))
                          : opt.label}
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
                  {t("step2.jump")} <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
