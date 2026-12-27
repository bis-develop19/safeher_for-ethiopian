import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguagePicker, SafeherLogo } from "@safeher/ui";
import { AdminAuthError, signInMainAdmin } from "../admin-auth";
export function AdminAuthPage({ onSignIn, onHome, serverError, onClearServerError }) {
    const { t: at } = useTranslation("admin");
    const { t } = useTranslation();
    const [mode, setMode] = useState("signin");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const visibleError = error || serverError;
    const handleSignIn = async (event) => {
        event.preventDefault();
        setError("");
        onClearServerError();
        const trimmedEmail = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setError(at("auth.invalidEmail"));
            return;
        }
        if (password.length < 12) {
            setError(at("auth.passwordMin"));
            return;
        }
        setBusy(true);
        try {
            const session = await signInMainAdmin(trimmedEmail, password);
            setPassword("");
            onSignIn(session);
        }
        catch (authError) {
            if (authError instanceof AdminAuthError) {
                setError(at(`auth.${authError.kind}`));
            }
            else {
                setError(at("auth.serverError"));
            }
        }
        finally {
            setBusy(false);
        }
    };
    const handleForgot = (event) => {
        event.preventDefault();
        setError("");
        const trimmedEmail = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setError(at("auth.invalidEmail"));
            return;
        }
        setError(at("auth.recoveryUnavailable"));
    };
    return (<main className="admin-auth-page">
      <div className="admin-auth-topbar">
        <LanguagePicker />
      </div>
      <section className="admin-auth-card" aria-labelledby="admin-auth-title">
        <div className="admin-auth-brand-row">
          <SafeherLogo className="admin-auth-logo" onClick={onHome}/>
          <span className="admin-auth-invite-pill">
            <ShieldCheck size={13}/>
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

        {mode === "signin" ? (<form className="admin-auth-form" onSubmit={handleSignIn} noValidate>
            <label className="admin-field">
              <span>{at("auth.emailLabel")}</span>
              <input type="email" name="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="admin@institution.org" required/>
            </label>

            <label className="admin-field">
              <span className="admin-auth-label-row">
                <span>{at("auth.passwordLabel")}</span>
                <button type="button" className="admin-auth-inline-link" onClick={() => {
                setError("");
                setMode("forgot");
            }}>
                  {at("auth.forgotPassword")}
                </button>
              </span>
              <span className="admin-password-wrap">
                <input type={showPassword ? "text" : "password"} name="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" minLength={12} placeholder={at("auth.passwordPlaceholder")} required/>
                <button type="button" className="admin-password-toggle" aria-label={showPassword ? at("auth.hidePassword") : at("auth.showPassword")} aria-pressed={showPassword} onClick={() => setShowPassword((current) => !current)}>
                  {showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </span>
            </label>

            {visibleError && <p className="admin-auth-error" role="alert">{visibleError}</p>}

            <button className="button button-gold admin-auth-submit" type="submit" disabled={busy}>
              {busy ? at("auth.signingIn") : at("auth.signIn")}
              <ArrowRight size={16}/>
            </button>
          </form>) : (<form className="admin-auth-form" onSubmit={handleForgot} noValidate>
            <label className="admin-field">
              <span>{at("auth.emailLabel")}</span>
              <input type="email" name="reset-email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="admin@institution.org" required/>
            </label>

            {visibleError && <p className="admin-auth-error" role="alert">{visibleError}</p>}

            <button className="button button-gold admin-auth-submit" type="submit">
              {at("auth.sendResetRequest")}
              <KeyRound size={15}/>
            </button>
            <button type="button" className="button button-outline admin-auth-submit" onClick={() => {
                setError("");
                setMode("signin");
            }}>
              <ArrowLeft size={15}/>
              {at("auth.backToSignIn")}
            </button>
          </form>)}

        <div className="admin-auth-security-note">
          <ShieldCheck size={15}/>
          <span>{at("auth.securityNotice")}</span>
        </div>
        <p className="admin-auth-footer-copy">
          © 2026 SAFEHER · {t("slogan")}
        </p>
      </section>
    </main>);
}
