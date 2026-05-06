import { motion, AnimatePresence } from "framer-motion";
import { Gamepad2, Monitor, Tv, BookOpen, MapPin, Lock } from "lucide-react";
import { Cohort, cohortConfig, SubOption } from "@/data/plans";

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
    onSelectSubOption(subOption === sub ? null : sub);
  };

  const activeConfig = activeCohort ? cohortConfig[activeCohort] : null;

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
            <p className="pp-cohort-desc">{activeConfig.description}</p>

            <div className="pp-sub-question">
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
