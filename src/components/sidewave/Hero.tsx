import { motion } from "framer-motion";
import WaveBackdrop from "./WaveBackdrop";

export default function Hero({ onStart, started = false }: { onStart: () => void; started?: boolean }) {
  return (
    <header className="sw-hero">
      <WaveBackdrop />
      <div className="sw-hero-inner">
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="sw-eyebrow"
        >
          <span className="sw-dot" /> Live · Australia-wide NBN coverage
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05 }}
        >
          The internet plan
          <br />
          <span className="sw-grad">that rides your wave.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18 }}
        >
          Compare every ISP plan available at your address — gaming, work,
          streaming or study — surfaced by an AI that reads how you actually
          use the internet.
        </motion.p>

        <motion.div
          className="sw-hero-cta"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.28 }}
        >
          <button className="sw-btn sw-btn-primary" onClick={onStart}>
            {started ? "Continue below ↓" : "Find my plan →"}
          </button>
        </motion.div>

        <motion.div
          className="sw-hero-marquee"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <div className="sw-marquee-track">
            <span className="sw-marquee-lead">Occom</span>
            <span>Superloop</span>
            <span>Aussie Broadband</span>
            <span>Telstra</span>
            <span>TPG</span>
            <span>Optus</span>
            <span>iiNet</span>
            <span>Tangerine</span>
            <span>Belong</span>
            <span>Spintel</span>
            <span>Vodafone</span>
            <span>Exetel</span>
          </div>
        </motion.div>
      </div>
    </header>
  );
}
