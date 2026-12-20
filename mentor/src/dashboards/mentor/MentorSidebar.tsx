import {
  BookOpen, BriefcaseBusiness, CalendarDays, ChevronDown, CircleHelp, HeartHandshake,
  LayoutDashboard, LogOut, Sparkles, Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SafeherLogo } from "@safeher/ui";
import type { DashboardSidebarProps } from "@safeher/types";

export function MentorSidebar({ route, go, mobileNav, signOut }: DashboardSidebarProps) {
  const { t } = useTranslation();
  const items = [
    { path: "/dashboard", title: t("dashboard"), icon: LayoutDashboard },
    { path: "/students", title: t("students"), icon: Users },
    { path: "/sessions", title: t("sessions"), icon: CalendarDays },
    { path: "/materials", title: t("materials"), icon: BookOpen },
    { path: "/opportunities", title: t("opportunities"), icon: BriefcaseBusiness },
  ];
  return <aside className={`sidebar sidebar-mentor ${mobileNav ? "sidebar-open" : ""}`}>
    <SafeherLogo onClick={() => go("/")} />
    <div className="workspace-switch"><span className="workspace-icon">M</span><span><b>{t("mentorStudio")}</b><small>{t("safeherNetwork")}</small></span><ChevronDown size={15} /></div>
    <nav className="side-nav" aria-label={t("mainNavigation")}><span className="nav-caption">{t("navWorkspace")}</span>
      {items.map(({ path, title, icon: Icon }) => <button key={path} className={`nav-item ${route === path ? "nav-active" : ""}`} onClick={() => go(path)}><Icon size={17} strokeWidth={1.8} /><span>{title}</span></button>)}
      <span className="nav-caption nav-caption-spaced">{t("navYourSpace")}</span>
      <button className={`nav-item ${route === "/settings" ? "nav-active" : ""}`} onClick={() => go("/settings")}><HeartHandshake size={17} /><span>{t("profile")}</span></button>
      <button className="nav-item" onClick={() => go("/settings")}><CircleHelp size={17} /><span>{t("support")}</span></button>
    </nav>
    <div className="sidebar-bottom"><div className="sidebar-quote"><Sparkles size={16} /><p>“{t("sidebarQuote")}”</p><small>{t("quoteAuthor")}</small></div><button className="nav-item signout-item" onClick={signOut}><LogOut size={17} /><span>{t("signOut")}</span></button><div className="sidebar-legal">SAFEHER · {t("slogan")}</div></div>
  </aside>;
}
