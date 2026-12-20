import { useState } from "react";
import {
  Bell, Check, ChevronDown, ChevronRight, Globe2, Menu, Search,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n, { changeLanguage, supportedLanguages } from "@safeher/i18n";
import { formatName } from "@safeher/utils";
import { SafeherLogo } from "./SafeherLogo";
import type { DashboardHeaderProps } from "@safeher/types";

const languageLabels: Record<(typeof supportedLanguages)[number], string> = {
  en: "English",
  am: "Amharic",
  ti: "Tigrinya",
  om: "Afan Oromo",
  so: "Somali",
};
const languages = supportedLanguages.map((code) => ({ code, label: languageLabels[code] }));

export function DashboardHeader({
  role, pageTitle, search, setSearch, notificationsOpen, setNotificationsOpen,
  userEmail, onHome, onProfile, onMobileMenu,
}: DashboardHeaderProps) {
  const { t } = useTranslation();
  return (
    <header className="topbar">
      <button className="icon-button mobile-menu" aria-label={t("openMenu")} onClick={onMobileMenu}><Menu size={20} /></button>
      <div className="breadcrumb"><SafeherLogo className="topbar-brand" imageClassName="topbar-brand-mark" onClick={onHome} /><ChevronRight size={14} /><strong>{pageTitle}</strong></div>
      <div className="topbar-actions">
        <label className="searchbox">
          <Search size={17} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} aria-label={t("searchLabel")} />
          <kbd>⌘ K</kbd>
        </label>
        <LanguagePicker />
        <div className="notification-wrap">
          <button className="icon-button notification-button" aria-label={t("notifications")} onClick={() => setNotificationsOpen(!notificationsOpen)}>
            <Bell size={19} /><span className="notification-dot" />
          </button>
          {notificationsOpen && <div className="notification-popover"><strong>{t("notifications")}</strong><p><span className="notification-dot inline-dot" /> {t("notificationMentorship")}</p><p><span className="notification-dot inline-dot" /> {t("notificationOpportunities")}</p></div>}
        </div>
        <button className="profile-chip" onClick={onProfile}>
          <span className="avatar avatar-gold">{userEmail.charAt(0).toUpperCase()}</span>
          <span className="profile-name">{formatName(userEmail)}</span>
          <ChevronDown size={14} />
        </button>
      </div>
      <span className="sr-only">{t(role === "user" ? "roleUser" : role)}</span>
    </header>
  );
}

export function LanguagePicker() {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  const languageCode = (i18n.resolvedLanguage || i18n.language).split("-")[0];
  const current = languages.find((language) => language.code === languageCode) || languages[0];
  return (
    <div className="language-wrap">
      <button className="language-button" onClick={() => setOpen((value) => !value)} aria-label={t("chooseLanguage")} aria-expanded={open} aria-haspopup="true"><Globe2 size={17} /><span>{current.code.toUpperCase()}</span><ChevronDown size={13} /></button>
      {open && <div className="language-menu" role="group" aria-label={t("chooseLanguage")}>{languages.map((language) => <button key={language.code} aria-pressed={current.code === language.code} onClick={() => { void changeLanguage(language.code); setOpen(false); }}>{language.label}{current.code === language.code && <Check size={14} />}</button>)}</div>}
    </div>
  );
}
