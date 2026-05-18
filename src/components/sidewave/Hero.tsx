import { motion } from "framer-motion";
import WaveBackdrop from "./WaveBackdrop";
import LanguageToggle from "../LanguageToggle";
import { useT } from "@/i18n/LanguageContext";

export default function Hero({ onStart, started = false }: { onStart: () => void; started?: boolean }) {
  const { t, lang } = useT();
  return (
    <header className="sw-hero">
      <WaveBackdrop />
      <div className="sw-hero-topbar">
        {started && <span className="sw-powered sw-powered-top">{t("powered.prefix")}<strong>{t("powered.brand")}</strong></span>}
        <LanguageToggle />
      </div>
      <motion.div
        className="sw-hero-inner"
        key={lang}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <span className="sw-eyebrow">
          <span className="sw-dot" /> {t("hero.eyebrow")}
        </span>

        <h1>
          {t("hero.title.l1")}
          <br />
          <span className="sw-grad">{t("hero.title.l2")}</span>
        </h1>

        <p>{t("hero.body")}</p>

        <div className="sw-hero-cta">
          <button className="sw-btn sw-btn-primary" onClick={onStart}>
            {started ? t("hero.cta.continue") : t("hero.cta.start")}
          </button>
          {!started && (
            <span className="sw-powered sw-powered-cta">{t("powered.prefix")}<strong>{t("powered.brand")}</strong></span>
          )}
        </div>

        <div className="sw-hero-marquee">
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
        </div>
      </motion.div>
    </header>
  );
}
