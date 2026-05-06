import { useEffect, useState, FormEvent } from "react";

type LeadPayload = {
  full_name: string;
  email: string;
  phone: string;
  source_page: string;
  submitted_at: string;
  consent: boolean;
};

/**
 * Placeholder submission function.
 * Swap the body of this function with a Supabase insert,
 * webhook POST, or CRM API call when backend is configured.
 */
async function submitLeadForm(payload: LeadPayload): Promise<void> {
  const existing = JSON.parse(localStorage.getItem("occom_leads") || "[]");
  existing.push(payload);
  localStorage.setItem("occom_leads", JSON.stringify(existing));
  await new Promise((r) => setTimeout(r, 600));
}

const STORAGE_KEY = "occom_lead_submitted";

// Brand tokens (match PlanPal Compare section)
const NAVY = "hsl(210 60% 17%)";
const NAVY_SOFT = "hsl(210 60% 17% / 0.92)";
const GREEN = "hsl(155 42% 49%)";
const GREEN_DARK = "hsl(155 42% 42%)";
const GREEN_SOFT = "hsl(155 50% 95%)";
const MUTED = "hsl(213 18% 52%)";
const BORDER = "hsl(214 22% 88%)";
const DESTRUCTIVE = "hsl(0 70% 50%)";

const AU_PHONE_REGEX = /^(?:\+?61|0)[2-478](?:[ -]?\d){8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const LeadCaptureModal = () => {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY)) return;

    let triggered = false;
    let delayTimer: number | undefined;
    const trigger = () => {
      if (triggered) return;
      triggered = true;
      cleanup();
      // Soft delay before showing modal so it doesn't feel intrusive
      delayTimer = window.setTimeout(() => {
        setOpen(true);
        document.body.style.overflow = "hidden";
      }, 6000);
    };

    const events: Array<keyof WindowEventMap> = [
      "scroll",
      "wheel",
      "touchstart",
      "touchmove",
      "keydown",
      "mousedown",
      "click",
    ];
    const opts: AddEventListenerOptions = { passive: true };
    events.forEach((ev) => window.addEventListener(ev, trigger, opts));
    // Fallback: open after 45s of inactivity so the lead is still captured
    const fallback = window.setTimeout(trigger, 45000);

    function cleanup() {
      events.forEach((ev) => window.removeEventListener(ev, trigger));
      window.clearTimeout(fallback);
    }

    return () => {
      cleanup();
      if (delayTimer) window.clearTimeout(delayTimer);
      document.body.style.overflow = "";
    };
  }, []);

  const validate = () => {
    const next: typeof errors = {};
    if (!fullName.trim()) next.name = "Please enter your full name.";
    if (!email.trim()) next.email = "Email is required.";
    else if (!EMAIL_REGEX.test(email.trim())) next.email = "Please enter a valid email.";
    const cleaned = phone.replace(/\s|-/g, "");
    if (!phone.trim()) next.phone = "Phone number is required.";
    else if (!AU_PHONE_REGEX.test(cleaned)) next.phone = "Please enter a valid Australian phone number.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      await submitLeadForm({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        source_page: "AI price-match landing page",
        submitted_at: new Date().toISOString(),
        consent: true,
      });
      localStorage.setItem(STORAGE_KEY, "1");
      setSuccess(true);
      setTimeout(() => {
        setClosing(true);
        setTimeout(() => {
          setOpen(false);
          document.body.style.overflow = "";
        }, 350);
      }, 1200);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const inputBase: React.CSSProperties = {
    borderColor: BORDER,
    color: "hsl(210 60% 12%)",
    background: "white",
    // @ts-expect-error css var
    "--tw-ring-color": "hsl(155 42% 49% / 0.3)",
  };

  return (
    <div
      className={`fixed inset-0 z-[1000] flex items-center justify-center px-4 py-6 transition-opacity duration-500 ${
        closing ? "opacity-0" : "opacity-100 animate-soft-fade-in"
      }`}
      style={{
        background: "hsl(210 60% 17% / 0.5)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
    >
      <div
        className={`relative w-full max-w-md rounded-2xl bg-white shadow-2xl transition-all duration-500 ${
          closing ? "translate-y-3 opacity-0" : "translate-y-0 opacity-100 animate-soft-slide-up"
        }`}
        style={{
          boxShadow: "0 25px 60px -15px hsl(210 30% 15% / 0.35), 0 8px 20px -8px hsl(210 30% 15% / 0.18)",
        }}
      >
        <div
          className="h-1.5 w-full rounded-t-2xl text-accent"
          style={{ background: `linear-gradient(90deg, ${NAVY} 0%, ${GREEN} 100%)` }}
        />

        <div className="p-6 sm:p-8">
          {success ? (
            <div className="py-8 text-center animate-fade-in">
              <div
                className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full"
                style={{ background: GREEN_SOFT }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={GREEN_DARK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold" style={{ color: NAVY }}>
                Thanks! Your personalised internet offer is ready.
              </h3>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <div
                  className="mb-3 inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider"
                  style={{ background: GREEN_SOFT, color: GREEN_DARK }}
                >
                  Exclusive Access
                </div>
                <h2
                  id="lead-modal-title"
                  className="text-2xl font-bold leading-tight sm:text-[26px]"
                  style={{ color: NAVY }}
                >
                  Unlock Your Personalised Internet Offer
                </h2>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: MUTED }}>
                  Enter your details to access Australia's first AI-powered real-time internet price-match tool.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="lead-name" className="mb-1.5 block text-sm font-medium" style={{ color: NAVY }}>
                    Full Name
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoComplete="name"
                    className="w-full rounded-lg border px-4 py-3 text-base outline-none transition focus:ring-2"
                    style={{ ...inputBase, borderColor: errors.name ? DESTRUCTIVE : BORDER }}
                    placeholder="Jane Smith"
                  />
                  {errors.name && <p className="mt-1 text-xs" style={{ color: DESTRUCTIVE }}>{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="lead-email" className="mb-1.5 block text-sm font-medium" style={{ color: NAVY }}>
                    Email Address
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    className="w-full rounded-lg border px-4 py-3 text-base outline-none transition focus:ring-2"
                    style={{ ...inputBase, borderColor: errors.email ? DESTRUCTIVE : BORDER }}
                    placeholder="jane@example.com"
                  />
                  {errors.email && <p className="mt-1 text-xs" style={{ color: DESTRUCTIVE }}>{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="lead-phone" className="mb-1.5 block text-sm font-medium" style={{ color: NAVY }}>
                    Phone Number
                  </label>
                  <input
                    id="lead-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    className="w-full rounded-lg border px-4 py-3 text-base outline-none transition focus:ring-2"
                    style={{ ...inputBase, borderColor: errors.phone ? DESTRUCTIVE : BORDER }}
                    placeholder="04xx xxx xxx"
                  />
                  {errors.phone && <p className="mt-1 text-xs" style={{ color: DESTRUCTIVE }}>{errors.phone}</p>}
                </div>

                {submitError && (
                  <div
                    className="rounded-lg px-3 py-2 text-sm"
                    style={{ background: "hsl(0 70% 50% / 0.08)", color: DESTRUCTIVE }}
                  >
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg px-5 py-3.5 text-base font-semibold text-white shadow-lg transition-all hover:brightness-110 hover:shadow-xl active:scale-[0.99] disabled:opacity-70"
                  style={{
                    background: `linear-gradient(135deg, ${NAVY} 0%, ${NAVY_SOFT} 100%)`,
                    boxShadow: `0 8px 20px -6px hsl(210 60% 17% / 0.4)`,
                  }}
                >
                  {submitting ? "Submitting…" : "Continue to My Offer"}
                </button>

                <p className="text-center text-xs leading-relaxed" style={{ color: MUTED }}>
                  By continuing, you agree to be contacted about your personalised internet offer. Your details will be handled securely.
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadCaptureModal;
