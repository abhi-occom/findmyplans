import { useRef, useState } from "react";
import PlanCompareSection from "@/components/PlanCompareSection";
import LeadCaptureModal from "@/components/LeadCaptureModal";
import Hero from "@/components/sidewave/Hero";

const Index = () => {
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
        <div>
          <strong>sidewave · Compare</strong>
          <span>Real-time AU NBN price match · Made in Australia 🇦🇺</span>
        </div>
        <span className="sw-footer-meta">© {new Date().getFullYear()} · Independent comparison</span>
      </footer>
      <LeadCaptureModal />
    </div>
  );
};

export default Index;
