import {
  Activity, ArrowRight, Bell, BriefcaseBusiness, Building2, GraduationCap,
  Handshake, HeartHandshake, ShieldAlert, ShieldCheck, UserCheck, Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SectionHeading, StatCard } from "@safeher/ui/primitives";
import { formatDate, formatNumber } from "@safeher/i18n";
import type { DemoAccount, DemoScholarship } from "@safeher/utils";
import type { AdminPortalState, AdminSection } from "../../admin-types";
import { getActiveUniversityAdmin } from "../../admin-store";

type MainDashboardProps = {
  portalState: AdminPortalState;
  accounts: DemoAccount[];
  scholarships: DemoScholarship[];
  onNavigate: (section: AdminSection) => void;
};

export function AdminDashboard({
  portalState,
  accounts,
  scholarships,
  onNavigate,
}: MainDashboardProps) {
  const { t: at } = useTranslation("admin");
  const { t } = useTranslation();

  const totalUsers = accounts.filter((a) => a.role === "user").length;
  const totalMentors = accounts.filter((a) => a.role === "mentor").length;
  const totalUniversities = portalState.universities.length;
  const activeUniAdmins = portalState.universityAdmins.filter((a) => a.status === "active").length;
  const publishedScholarships = scholarships.filter(
    (s) => s.status === "published" && !portalState.scholarshipMeta[s.id]?.archived,
  ).length;
  const pendingMentorRequests = portalState.collaborations.filter(
    (c) => c.initiatedBy === "mentor" && c.status === "pending",
  ).length;
  const protectionReportsCount = 4; // Synthetic in-memory demo reports count shown inside Protection workspace
  const platformActivities = portalState.auditLogs.length;

  const mainNotifications = portalState.notifications.filter((n) => n.scope === "main").slice(0, 4);
  const recentAudit = portalState.auditLogs.slice(0, 5);

  const collabByStatus = [
    { key: "pending", count: portalState.collaborations.filter((c) => c.status === "pending").length },
    { key: "accepted", count: portalState.collaborations.filter((c) => c.status === "accepted").length },
    { key: "moreInformation", count: portalState.collaborations.filter((c) => c.status === "moreInformation").length },
    { key: "declined", count: portalState.collaborations.filter((c) => c.status === "declined").length },
    { key: "ended", count: portalState.collaborations.filter((c) => c.status === "ended").length },
  ];
  const maxCollab = Math.max(1, ...collabByStatus.map((c) => c.count));

  return (
    <div className="page-stack">
      <section className="admin-welcome">
        <div>
          <span className="welcome-kicker">{at("roles.mainAdmin")} · {t("ethiopiaAdmin")}</span>
          <h2>{t("adminWelcomeTitle")}</h2>
          <p>{t("adminWelcomeDesc")}</p>
        </div>
        <button className="button button-ghost-light" onClick={() => onNavigate("analytics")}>
          {at("mainNav.analytics")} <ArrowRight size={16} />
        </button>
      </section>

      <p className="admin-demo-notice">
        <ShieldAlert size={15} />
        {at("dashboard.demoDataNotice")}
      </p>

      <section className="stat-grid admin-stats admin-stats-eight">
        <StatCard label={at("dashboard.totalUsers")} value={formatNumber(totalUsers)} note={at("dashboard.demoRecords")} icon={Users} trend={at("accounts.userRole")} />
        <StatCard label={at("dashboard.totalMentors")} value={formatNumber(totalMentors)} note={at("dashboard.demoRecords")} icon={HeartHandshake} trend={at("accounts.mentorRole")} />
        <StatCard label={at("dashboard.totalUniversities")} value={formatNumber(totalUniversities)} note={at("dashboard.registeredPartners")} icon={Building2} trend={at("accounts.active")} />
        <StatCard label={at("dashboard.activeUniAdmins")} value={formatNumber(activeUniAdmins)} note={at("dashboard.onePerUniRule")} icon={UserCheck} trend={at("accounts.active")} />
        <StatCard label={at("dashboard.publishedScholarships")} value={formatNumber(publishedScholarships)} note={at("dashboard.liveOpportunities")} icon={BriefcaseBusiness} trend={at("scholarships.published")} />
        <StatCard label={at("dashboard.pendingMentorRequests")} value={formatNumber(pendingMentorRequests)} note={at("dashboard.awaitingUniReview")} icon={Handshake} trend={at("collab.status.pending")} />
        <StatCard label={at("dashboard.protectionReports")} value={`${formatNumber(protectionReportsCount)}`} note={at("dashboard.privateWorkflows")} icon={ShieldCheck} trend={at("protection.adminOnly")} />
        <StatCard label={at("dashboard.platformActivities")} value={formatNumber(platformActivities)} note={at("dashboard.auditEntries")} icon={Activity} trend={at("mainNav.auditLogs")} />
      </section>

      <div className="admin-chart-grid">
        <section className="panel chart-panel">
          <div className="chart-header">
            <div>
              <span className="eyebrow">{at("mainNav.collaborations")}</span>
              <h3>{at("dashboard.collaborationOverview")}</h3>
            </div>
            <button className="admin-text-action" onClick={() => onNavigate("collaborations")}>
              {at("common.all")} <ArrowRight size={14} />
            </button>
          </div>
          <div className="admin-bar-list">
            {collabByStatus.map((item) => (
              <div className="admin-bar-row" key={item.key}>
                <span>{at(`collab.status.${item.key}`)}</span>
                <div className="admin-bar-track">
                  <i style={{ width: `${Math.round((item.count / maxCollab) * 100)}%` }} />
                </div>
                <strong>{formatNumber(item.count)}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="panel programs-panel">
          <SectionHeading
            eyebrow={at("mainNav.notifications")}
            title={at("dashboard.notificationsTitle")}
            action={at("common.all")}
            onAction={() => onNavigate("notifications")}
          />
          {mainNotifications.length ? (
            <ul className="protection-audit-list">
              {mainNotifications.map((notice) => (
                <li key={notice.id}>
                  <span className="protection-audit-icon"><Bell size={14} /></span>
                  <div>
                    <strong>{notice.title}</strong>
                    <small>{notice.body}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-empty-state compact"><p>{at("comm.noNotifications")}</p></div>
          )}
        </section>
      </div>

      <div className="admin-chart-grid">
        <section className="panel admin-table-panel">
          <SectionHeading
            eyebrow={at("roles.mainAdmin")}
            title={at("universities.title")}
            action={at("common.all")}
            onAction={() => onNavigate("universities")}
          />
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{at("universities.name")}</th>
                  <th>{at("universities.location")}</th>
                  <th>{at("universities.assignedAdmin")}</th>
                  <th>{at("common.status")}</th>
                </tr>
              </thead>
              <tbody>
                {portalState.universities.map((uni) => {
                  const admin = getActiveUniversityAdmin(portalState.universityAdmins, uni.id);
                  return (
                    <tr key={uni.id}>
                      <td><strong>{uni.name}</strong></td>
                      <td>{uni.location}</td>
                      <td>{admin ? admin.name : at("universities.unassigned")}</td>
                      <td>
                        <span className={`admin-status-badge status-${uni.status}`}>
                          {at(`accounts.${uni.status}`)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <SectionHeading
            eyebrow={at("mainNav.auditLogs")}
            title={at("dashboard.recentActivity")}
            action={at("common.all")}
            onAction={() => onNavigate("audit-logs")}
          />
          {recentAudit.length ? (
            <ul className="protection-audit-list">
              {recentAudit.map((entry) => (
                <li key={entry.id}>
                  <span className="protection-audit-icon"><Activity size={14} /></span>
                  <div>
                    <strong>{entry.action}</strong>
                    <small>{entry.actor} · {entry.targetName}</small>
                  </div>
                  <time>{formatDate(entry.at, { month: "short", day: "numeric" })}</time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-empty-state compact"><p>{at("accounts.noActivity")}</p></div>
          )}
        </section>
      </div>

      <section className="admin-quick-actions">
        <button onClick={() => onNavigate("universities")}><GraduationCap size={18} /><span>{at("mainNav.universities")}</span><ArrowRight size={15} /></button>
        <button onClick={() => onNavigate("users")}><Users size={18} /><span>{at("mainNav.users")}</span><ArrowRight size={15} /></button>
        <button onClick={() => onNavigate("scholarships")}><BriefcaseBusiness size={18} /><span>{at("mainNav.scholarships")}</span><ArrowRight size={15} /></button>
      </section>
    </div>
  );
}
