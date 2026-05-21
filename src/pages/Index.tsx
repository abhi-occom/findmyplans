import { useRef, useState } from "react";
import PlanCompareSection from "@/components/PlanCompareSection";
import LeadCaptureModal from "@/components/LeadCaptureModal";
import Hero from "@/components/sidewave/Hero";
import DebugPanel from "@/components/DebugPanel";
import { useT } from "@/i18n/LanguageContext";

const Index = () => {
  const { t } = useT();
  const compareRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const handleStart = () => {
    setStarted(true);
    requestAnimationFrame(() => {
      window.setTimeout(() => {
        compareRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    });
  };
  return (
    <div className="sw-root">
      <Hero onStart={handleStart} started={started} />
      {started && (
        <div ref={compareRef}>
          <PlanCompareSection />
        </div>
      )}
      <footer className="sw-footer">
        <div className="sw-footer-left">
          <strong>{t("footer.brand")}</strong>
          <span className="sw-footer-tag">{t("footer.tag")}</span>
          <span className="sw-powered sw-powered-footer">{t("powered.prefix")}<strong>{t("powered.brand")}</strong></span>
        </div>
        <span className="sw-footer-meta">{t("footer.meta", { year: new Date().getFullYear() })}</span>
      </footer>
      <LeadCaptureModal />
      <DebugPanel />
    </div>
  );
};

export default Index;
