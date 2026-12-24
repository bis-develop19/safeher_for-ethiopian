import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguagePicker, SafeherLogo } from "@safeher/ui";
import type { AdminSession, AdminTier, UniversityRecord } from "../admin-types";

type AdminAuthPageProps = {
  universities: UniversityRecord[];
  onSignIn: (session: AdminSession) => void;
  onHome: () => void;
};

export function AdminAuthPage({ universities, onSignIn, onHome }: AdminAuthPageProps) {
  const { t: at } = useTranslation("admin");
  const { t } = useTranslation();
  const [mode, setMode] = useState<"signin" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [tier, setTier] = useState<AdminTier>("main");
  const activeUniversities = universities.filter((u) => u.status === "active");
  const [universityId, setUniversityId] = useState(() => activeUniversities[0]?.id || universities[0]?.id || "");
  const [error, setError] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSignIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(at("auth.invalidEmail"));
      return;
    }
    if (password.length < 8) {
      setError(at("auth.passwordMin"));
      return;
    }
    if (tier === "university" && !universityId) {
      setError(at("auth.selectUniversityRequired"));
      return;
    }
    setBusy(true);
    const derivedName = trimmedEmail
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
    window.setTimeout(() => {
      onSignIn({
        email: trimmedEmail,
        name: derivedName || (tier === "main" ? "Main Admin" : "University Admin"),
        tier,
        universityId: tier === "university" ? universityId : undefined,
      });
      setBusy(false);
    }, 200);
  };

  const handleForgot = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setForgotMessage("");
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(at("auth.invalidEmail"));
      return;
    }
    setForgotMessage(at("auth.forgotSentNotice", { email: trimmedEmail }));
  };

  return (
    <main className="admin-auth-page">
      <div className="admin-auth-topbar">
        <LanguagePicker />
      </div>
      <section className="admin-auth-card" aria-labelledby="admin-auth-title">
        <div className="admin-auth-brand-row">
          <SafeherLogo className="admin-auth-logo" onClick={onHome} />
          <span className="admin-auth-invite-pill">
            <ShieldCheck size={13} />
            {at("auth.inviteOnly")}
          </span>
        </div>

        <span className="admin-module-eyebrow">{at("auth.portalEyebrow")}</span>
        <h1 id="admin-auth-title">
          {mode === "signin" ? at("auth.title") : at("auth.forgotTitle")}
        </h1>
        <p className="admin-auth-subtitle">
          {mode === "signin" ? at("auth.subtitle") : at("auth.forgotSubtitle")}
        </p>

        {mode === "signin" ? (
          <form className="admin-auth-form" onSubmit={handleSignIn} noValidate>
            <label className="admin-field">
              <span>{at("auth.emailLabel")}</span>
              <input
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="admin@institution.org"
                required
              />
            </label>

            <label className="admin-field">
              <span className="admin-auth-label-row">
                <span>{at("auth.passwordLabel")}</span>
                <button
                  type="button"
                  className="admin-auth-inline-link"
                  onClick={() => {
                    setError("");
                    setForgotMessage("");
                    setMode("forgot");
                  }}
                >
                  {at("auth.forgotPassword")}
                </button>
              </span>
              <span className="admin-password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  minLength={8}
                  placeholder={at("auth.passwordPlaceholder")}
                  required
                />
                <button
                  type="button"
                  className="admin-password-toggle"
                  aria-label={showPassword ? at("auth.hidePassword") : at("auth.showPassword")}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>

            <fieldset className="admin-auth-role-box">
              <legend>{at("auth.workspaceScope")}</legend>
              <div className="admin-auth-role-options">
                <button
                  type="button"
                  className={`admin-auth-role-option ${tier === "main" ? "active" : ""}`}
                  aria-pressed={tier === "main"}
                  onClick={() => setTier("main")}
                >
                  <strong>{at("roles.mainAdmin")}</strong>
                  <small>{at("auth.mainAdminHint")}</small>
                </button>
                <button
                  type="button"
                  className={`admin-auth-role-option ${tier === "university" ? "active" : ""}`}
                  aria-pressed={tier === "university"}
                  onClick={() => setTier("university")}
                >
                  <strong>{at("roles.universityAdmin")}</strong>
                  <small>{at("auth.universityAdminHint")}</small>
                </button>
              </div>
              {tier === "university" && (
                <label className="admin-field admin-auth-uni-select">
                  <span>{at("auth.assignedUniversity")}</span>
                  <select
                    value={universityId}
                    onChange={(event) => setUniversityId(event.target.value)}
                    required
                  >
                    {activeUniversities.map((uni) => (
                      <option key={uni.id} value={uni.id}>
                        {uni.name} ({uni.code})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </fieldset>

            {error && <p className="admin-auth-error" role="alert">{error}</p>}

            <button className="button button-gold admin-auth-submit" type="submit" disabled={busy}>
              {busy ? at("auth.signingIn") : at("auth.signIn")}
              <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <form className="admin-auth-form" onSubmit={handleForgot} noValidate>
            <label className="admin-field">
              <span>{at("auth.emailLabel")}</span>
              <input
                type="email"
                name="reset-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="admin@institution.org"
                required
              />
            </label>

            {error && <p className="admin-auth-error" role="alert">{error}</p>}
            {forgotMessage && (
              <div className="admin-auth-success" role="status">
                <KeyRound size={15} />
                <span>{forgotMessage}</span>
              </div>
            )}

            <button className="button button-gold admin-auth-submit" type="submit">
              {at("auth.sendResetRequest")}
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="button button-outline admin-auth-submit"
              onClick={() => {
                setError("");
                setForgotMessage("");
                setMode("signin");
              }}
            >
              <ArrowLeft size={15} />
              {at("auth.backToSignIn")}
            </button>
          </form>
        )}

        <div className="admin-auth-demo-note">
          <ShieldCheck size={15} />
          <span>{at("auth.demoNotice")}</span>
        </div>
        <p className="admin-auth-footer-copy">
          © 2026 SAFEHER · {t("slogan")}
        </p>
      </section>
    </main>
  );
}
