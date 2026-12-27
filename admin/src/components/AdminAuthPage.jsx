import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguagePicker, SafeherLogo } from "@safeher/ui";
import { authenticateDemoAccount, findDemoAccountByEmail } from "@safeher/utils";
export function AdminAuthPage({ universities, onSignIn, onHome }) {
    const { t: at } = useTranslation("admin");
    const { t } = useTranslation();
    const [mode, setMode] = useState("signin");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [forgotMessage, setForgotMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const candidate = email.trim() ? findDemoAccountByEmail(email) : undefined;
    const assignedUniversity = candidate?.role === "university_admin"
        ? universities.find((university) => university.id === candidate.universityId)
        : undefined;
    const handleSignIn = async (event) => {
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
        setBusy(true);
        try {
            const account = await authenticateDemoAccount(trimmedEmail, password);
            if (!account) {
                setError(at("auth.invalidCredentials"));
                return;
            }
            if (account.role !== "main_admin" && account.role !== "university_admin") {
                setError(at("auth.roleRestricted"));
                return;
            }
            onSignIn({
                accountId: account.id,
                email: account.email,
                name: account.name,
                tier: account.role === "main_admin" ? "main" : "university",
                universityId: account.role === "university_admin" ? account.universityId : undefined,
            });
        }
        finally {
            setBusy(false);
        }
    };
    const handleForgot = (event) => {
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
                setForgotMessage("");
                setMode("forgot");
            }}>
                  {at("auth.forgotPassword")}
                </button>
              </span>
              <span className="admin-password-wrap">
                <input type={showPassword ? "text" : "password"} name="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" minLength={8} placeholder={at("auth.passwordPlaceholder")} required/>
                <button type="button" className="admin-password-toggle" aria-label={showPassword ? at("auth.hidePassword") : at("auth.showPassword")} aria-pressed={showPassword} onClick={() => setShowPassword((current) => !current)}>
                  {showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </span>
            </label>

            {candidate?.role === "university_admin" && (<label className="admin-field admin-auth-uni-select">
                <span>{at("auth.assignedUniversity")}</span>
                <input value={assignedUniversity?.name || candidate.institution} readOnly aria-readonly="true"/>
              </label>)}

            {error && <p className="admin-auth-error" role="alert">{error}</p>}

            <button className="button button-gold admin-auth-submit" type="submit" disabled={busy}>
              {busy ? at("auth.signingIn") : at("auth.signIn")}
              <ArrowRight size={16}/>
            </button>
          </form>) : (<form className="admin-auth-form" onSubmit={handleForgot} noValidate>
            <label className="admin-field">
              <span>{at("auth.emailLabel")}</span>
              <input type="email" name="reset-email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="admin@institution.org" required/>
            </label>

            {error && <p className="admin-auth-error" role="alert">{error}</p>}
            {forgotMessage && (<div className="admin-auth-success" role="status">
                <KeyRound size={15}/>
                <span>{forgotMessage}</span>
              </div>)}

            <button className="button button-gold admin-auth-submit" type="submit">
              {at("auth.sendResetRequest")}
              <ArrowRight size={16}/>
            </button>
            <button type="button" className="button button-outline admin-auth-submit" onClick={() => {
                setError("");
                setForgotMessage("");
                setMode("signin");
            }}>
              <ArrowLeft size={15}/>
              {at("auth.backToSignIn")}
            </button>
          </form>)}

        <div className="admin-auth-demo-note">
          <ShieldCheck size={15}/>
          <span>{at("auth.demoNotice")}</span>
        </div>
        <p className="admin-auth-footer-copy">
          © 2026 SAFEHER · {t("slogan")}
        </p>
      </section>
    </main>);
}
