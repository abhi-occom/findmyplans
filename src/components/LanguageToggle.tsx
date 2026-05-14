import { motion } from "framer-motion";
import { useT } from "@/i18n/LanguageContext";
import { Lang } from "@/i18n/translations";

export default function LanguageToggle() {
  const { lang, setLang, t } = useT();
  const opts: { value: Lang; label: string }[] = [
    { value: "en", label: t("lang.en") },
    { value: "zh", label: t("lang.zh") },
  ];
  return (
    <div className="sw-lang-toggle" role="group" aria-label={t("lang.label")}>
      {opts.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            className={`sw-lang-opt ${active ? "active" : ""}`}
            onClick={() => setLang(o.value)}
            aria-pressed={active}
          >
            {active && (
              <motion.span
                layoutId="sw-lang-pill"
                className="sw-lang-pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="sw-lang-text">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
