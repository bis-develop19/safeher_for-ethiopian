import {
  ChevronDown, CircleHelp, HeartHandshake, LayoutDashboard, LogOut, Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SafeherLogo } from "@safeher/ui";
import { extensions, pillars } from "@safeher/ui/data";
import type { DashboardSidebarProps } from "@safeher/types";

export function UserSidebar({ route, go, mobileNav, signOut }: DashboardSidebarProps) {
  const { t } = useTranslation();
  const baseItems = [{ path: "/dashboard", title: t("dashboard"), icon: LayoutDashboard }];
  const pillarItems = pillars.map((pillar) => ({ path: `/${pillar.id}`, title: t(pillar.titleKey), icon: pillar.icon }));
  const extensionItems = extensions.map((extension) => ({ path: `/${extension.id}`, title: t(extension.titleKey), icon: extension.icon }));
  return <aside className={`sidebar sidebar-user ${mobileNav ? "sidebar-open" : ""}`}>
    <SafeherLogo onClick={() => go("/")} />
    <div className="workspace-switch"><span className="workspace-icon">S</span><span><b>{t("memberSpace")}</b><small>{t("personalDashboard")}</small></span><ChevronDown size={15} /></div>
    <nav className="side-nav" aria-label={t("mainNavigation")}><span className="nav-caption">{t("navWorkspace")}</span>
      {[...baseItems, ...pillarItems, ...extensionItems].map(({ path, title, icon: Icon }) => <button key={path} className={`nav-item ${route === path ? "nav-active" : ""}`} onClick={() => go(path)}><Icon size={17} strokeWidth={1.8} /><span>{title}</span>{path === "/protect" && <span className="nav-live-dot" />}</button>)}
      <span className="nav-caption nav-caption-spaced">{t("navYourSpace")}</span>
      <button className={`nav-item ${route === "/settings" ? "nav-active" : ""}`} onClick={() => go("/settings")}><HeartHandshake size={17} /><span>{t("profile")}</span></button>
      <button className="nav-item" onClick={() => go("/settings")}><CircleHelp size={17} /><span>{t("support")}</span></button>
    </nav>
    <div className="sidebar-bottom"><div className="sidebar-quote"><Sparkles size={16} /><p>“{t("sidebarQuote")}”</p><small>{t("quoteAuthor")}</small></div><button className="nav-item signout-item" onClick={signOut}><LogOut size={17} /><span>{t("signOut")}</span></button><div className="sidebar-legal">SAFEHER · {t("slogan")}</div></div>
  </aside>;
}
