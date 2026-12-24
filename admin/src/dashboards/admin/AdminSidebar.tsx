import {
  BarChart3, Bell, BriefcaseBusiness, Building2, CalendarDays, FileSpreadsheet,
  Handshake, HeartHandshake, History, LayoutDashboard, LogOut, MailPlus,
  MessageCircle, Settings, ShieldCheck, TrendingUp, UserCheck, Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SafeherLogo } from "@safeher/ui";
import type { AdminSection, AdminTier } from "../../admin-types";

type AdminSidebarProps = {
  tier: AdminTier;
  assignedUniversityName?: string;
  activeSection: AdminSection;
  unreadCount: number;
  mobileNav: boolean;
  onNavigate: (section: AdminSection) => void;
  onHome: () => void;
  onSignOut: () => void;
};

export function AdminSidebar({
  tier,
  assignedUniversityName,
  activeSection,
  unreadCount,
  mobileNav,
  onNavigate,
  onHome,
  onSignOut,
}: AdminSidebarProps) {
  const { t: at } = useTranslation("admin");
  const { t } = useTranslation();

  const mainNav: Array<{ section: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
    { section: "dashboard", label: at("mainNav.dashboard"), icon: LayoutDashboard },
    { section: "universities", label: at("mainNav.universities"), icon: Building2 },
    { section: "university-admins", label: at("mainNav.universityAdmins"), icon: UserCheck },
    { section: "users", label: at("mainNav.users"), icon: Users },
    { section: "mentors", label: at("mainNav.mentors"), icon: HeartHandshake },
    { section: "collaborations", label: at("mainNav.collaborations"), icon: Handshake },
    { section: "scholarships", label: at("mainNav.scholarships"), icon: BriefcaseBusiness },
    { section: "protection", label: at("mainNav.protection"), icon: ShieldCheck },
    { section: "notifications", label: at("mainNav.notifications"), icon: Bell },
    { section: "analytics", label: at("mainNav.analytics"), icon: BarChart3 },
    { section: "audit-logs", label: at("mainNav.auditLogs"), icon: History },
    { section: "settings", label: at("mainNav.settings"), icon: Settings },
  ];

  const uniNav: Array<{ section: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
    { section: "dashboard", label: at("uniNav.dashboard"), icon: LayoutDashboard },
    { section: "university-profile", label: at("uniNav.universityProfile"), icon: Building2 },
    { section: "mentor-directory", label: at("uniNav.mentorDirectory"), icon: HeartHandshake },
    { section: "invite-mentor", label: at("uniNav.inviteMentor"), icon: MailPlus },
    { section: "mentor-requests", label: at("uniNav.mentorRequests"), icon: Users },
    { section: "my-collaborations", label: at("uniNav.myCollaborations"), icon: Handshake },
    { section: "messages", label: at("uniNav.messages"), icon: MessageCircle },
    { section: "meetings", label: at("uniNav.meetings"), icon: CalendarDays },
    { section: "mentor-performance", label: at("uniNav.mentorPerformance"), icon: TrendingUp },
    { section: "collaboration-reports", label: at("uniNav.collaborationReports"), icon: FileSpreadsheet },
    { section: "notifications", label: at("mainNav.notifications"), icon: Bell },
    { section: "settings", label: at("mainNav.settings"), icon: Settings },
  ];

  const items = tier === "main" ? mainNav : uniNav;

  return (
    <aside className={`sidebar sidebar-admin ${mobileNav ? "sidebar-open" : ""}`}>
      <SafeherLogo onClick={onHome} />
      <div className="workspace-switch">
        <span className="workspace-icon">{tier === "main" ? "A" : "U"}</span>
        <span>
          <b>{tier === "main" ? at("roles.mainAdmin") : at("roles.universityAdmin")}</b>
          <small>{tier === "main" ? t("ethiopiaAdmin") : (assignedUniversityName || t("ethiopiaAdmin"))}</small>
        </span>
      </div>
      <nav className="side-nav" aria-label={t("mainNavigation")}>
        <span className="nav-caption">{tier === "main" ? at("nav.tools") : at("roles.universityAdmin")}</span>
        {items.map(({ section, label, icon: Icon }) => (
          <button
            key={section}
            className={`nav-item ${activeSection === section ? "nav-active" : ""}`}
            onClick={() => onNavigate(section)}
          >
            <Icon size={17} strokeWidth={1.8} />
            <span>{label}</span>
            {section === "notifications" && unreadCount > 0 && <span className="nav-live-dot" />}
            {section === "protection" && <span className="nav-live-dot" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-item signout-item" onClick={onSignOut}>
          <LogOut size={17} />
          <span>{at("mainNav.logout")}</span>
        </button>
        <div className="sidebar-legal">SAFEHER · {t("slogan")}</div>
      </div>
    </aside>
  );
}
