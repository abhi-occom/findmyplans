import { useRef } from "react";
import PlanCompareSection from "@/components/PlanCompareSection";
import LeadCaptureModal from "@/components/LeadCaptureModal";
import Hero from "@/components/sidewave/Hero";

const Index = () => {
  const compareRef = useRef<HTMLDivElement>(null);
  return (
    <div className="sw-root">
      <Hero
        onStart={() =>
          compareRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
      />
      <div ref={compareRef}>
        <PlanCompareSection />
      </div>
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
