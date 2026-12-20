import { useEffect, useState } from "react";
import {
  BriefcaseBusiness, ChevronDown, CircleHelp, GraduationCap, HeartHandshake,
  LayoutDashboard, Lightbulb, LogOut, ShieldCheck, Sparkles, Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SafeherLogo } from "@safeher/ui";
import type { DashboardSidebarProps } from "@safeher/types";
import { getAdminModule, navigateAdminModule } from "../../../apps/admin/src/admin-navigation";

export function AdminSidebar({ route, go, mobileNav, signOut }: DashboardSidebarProps) {
  const { t } = useTranslation();
  const { t: at } = useTranslation("admin");
  const [activeModule, setActiveModule] = useState(getAdminModule);
  useEffect(() => {
    const sync = () => setActiveModule(getAdminModule());
    window.addEventListener("popstate", sync);
    window.addEventListener("safeher:admin-module-change", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("safeher:admin-module-change", sync);
    };
  }, []);
  const items = [
    { path: "/dashboard", title: t("dashboard"), icon: LayoutDashboard },
    { path: "/students", title: t("users"), icon: Users },
    { path: "/mentors", title: t("mentors"), icon: HeartHandshake },
    { path: "/institutions", title: t("universities"), icon: GraduationCap },
    { path: "/protect", title: t("protect"), icon: ShieldCheck },
    { path: "/opportunities", title: t("opportunities"), icon: BriefcaseBusiness },
    { path: "/innovation", title: t("innovation"), icon: Lightbulb },
    { path: "/career", title: t("career"), icon: BriefcaseBusiness },
  ];
  return <aside className={`sidebar sidebar-admin ${mobileNav ? "sidebar-open" : ""}`}>
    <SafeherLogo onClick={() => go("/")} />
    <div className="workspace-switch"><span className="workspace-icon">A</span><span><b>{t("nationalWorkspace")}</b><small>{t("ethiopiaAdmin")}</small></span><ChevronDown size={15} /></div>
    <nav className="side-nav" aria-label={t("mainNavigation")}><span className="nav-caption">{t("navWorkspace")}</span>
      {items.map(({ path, title, icon: Icon }) => <button key={path} className={`nav-item ${route === path && !(path === "/dashboard" && activeModule) ? "nav-active" : ""}`} onClick={() => go(path)}><Icon size={17} strokeWidth={1.8} /><span>{title}</span>{path === "/protect" && <span className="nav-live-dot" />}</button>)}
      <span className="nav-caption nav-caption-spaced">{at("nav.tools")}</span>
      <button className={`nav-item ${activeModule === "scholarships" ? "nav-active" : ""}`} onClick={() => navigateAdminModule("scholarships")}><BriefcaseBusiness size={17} strokeWidth={1.8} /><span>{at("nav.scholarships")}</span></button>
      <button className={`nav-item ${activeModule === "users" ? "nav-active" : ""}`} onClick={() => navigateAdminModule("users")}><Users size={17} strokeWidth={1.8} /><span>{at("nav.users")}</span></button>
      <button className={`nav-item ${activeModule === "mentors" ? "nav-active" : ""}`} onClick={() => navigateAdminModule("mentors")}><HeartHandshake size={17} strokeWidth={1.8} /><span>{at("nav.mentors")}</span></button>
      <span className="nav-caption nav-caption-spaced">{t("navYourSpace")}</span>
      <button className={`nav-item ${route === "/settings" ? "nav-active" : ""}`} onClick={() => go("/settings")}><HeartHandshake size={17} /><span>{t("profile")}</span></button>
      <button className="nav-item" onClick={() => go("/settings")}><CircleHelp size={17} /><span>{t("support")}</span></button>
    </nav>
    <div className="sidebar-bottom"><div className="sidebar-quote"><Sparkles size={16} /><p>“{t("sidebarQuote")}”</p><small>{t("quoteAuthor")}</small></div><button className="nav-item signout-item" onClick={signOut}><LogOut size={17} /><span>{t("signOut")}</span></button><div className="sidebar-legal">SAFEHER · {t("slogan")}</div></div>
  </aside>;
}
