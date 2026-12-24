import { useMemo, useState } from "react";
import { ArrowRight, BarChart3, History, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { changeLanguage, formatDate, formatNumber, formatTime, supportedLanguages } from "@safeher/i18n";
import type { DemoAccount, DemoScholarship } from "@safeher/utils";
import type { AdminPortalState, AdminSession, AuditCategory } from "../admin-types";
import { getUniversityName } from "../admin-store";

const languageNames: Record<(typeof supportedLanguages)[number], string> = {
  en: "English",
  am: "Amharic",
  ti: "Tigrinya",
  om: "Afan Oromo",
  so: "Somali",
};

export function ReportsAnalyticsPage({
  portalState,
  accounts,
  scholarships,
}: {
  portalState: AdminPortalState;
  accounts: DemoAccount[];
  scholarships: DemoScholarship[];
}) {
  const { t: at } = useTranslation("admin");
  const users = accounts.filter((a) => a.role === "user");
  const mentors = accounts.filter((a) => a.role === "mentor");
  const activeUnis = portalState.universities.filter((u) => u.status === "active").length;
  const activeUniAdmins = portalState.universityAdmins.filter((a) => a.status === "active").length;
  const publishedScholarships = scholarships.filter((s) => s.status === "published").length;

  const statusBreakdown = (items: Array<{ status: string }>) => {
    const counts: Record<string, number> = {};
    for (const item of items) counts[item.status] = (counts[item.status] || 0) + 1;
    return counts;
  };

  const userStatuses = statusBreakdown(users);
  const mentorStatuses = statusBreakdown(mentors);
  const collabStatuses = statusBreakdown(portalState.collaborations);

  return (
    <div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">{at("roles.mainAdmin")}</span>
          <h2>{at("mainNav.analytics")}</h2>
          <p>{at("analytics.subtitle")}</p>
        </div>
      </header>

      <p className="admin-demo-notice">
        <BarChart3 size={15} />
        {at("analytics.realCountsNotice")}
      </p>

      <section className="protection-stat-grid">
        <article className="protection-stat"><span>{at("dashboard.totalUsers")}</span><strong>{formatNumber(users.length)}</strong></article>
        <article className="protection-stat"><span>{at("dashboard.totalMentors")}</span><strong>{formatNumber(mentors.length)}</strong></article>
        <article className="protection-stat"><span>{at("dashboard.totalUniversities")}</span><strong>{formatNumber(activeUnis)}</strong></article>
        <article className="protection-stat"><span>{at("dashboard.activeUniAdmins")}</span><strong>{formatNumber(activeUniAdmins)}</strong></article>
        <article className="protection-stat"><span>{at("dashboard.publishedScholarships")}</span><strong>{formatNumber(publishedScholarships)}</strong></article>
        <article className="protection-stat"><span>{at("dashboard.platformActivities")}</span><strong>{formatNumber(portalState.auditLogs.length)}</strong></article>
      </section>

      <div className="admin-analytics-grid">
        <section className="panel admin-module-panel">
          <h3>{at("accounts.usersTitle")}</h3>
          <div className="admin-bar-list">
            {["active", "pending", "inactive", "suspended"].map((st) => {
              const count = userStatuses[st] || 0;
              const pct = users.length ? Math.round((count / users.length) * 100) : 0;
              return (
                <div className="admin-bar-row" key={st}>
                  <span>{at(`accounts.${st}`)}</span>
                  <div className="admin-bar-track"><i style={{ width: `${pct}%` }} /></div>
                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel admin-module-panel">
          <h3>{at("accounts.mentorsTitle")}</h3>
          <div className="admin-bar-list">
            {["active", "pending", "inactive", "suspended"].map((st) => {
              const count = mentorStatuses[st] || 0;
              const pct = mentors.length ? Math.round((count / mentors.length) * 100) : 0;
              return (
                <div className="admin-bar-row" key={st}>
                  <span>{at(`accounts.${st}`)}</span>
                  <div className="admin-bar-track"><i style={{ width: `${pct}%` }} /></div>
                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel admin-module-panel admin-span-two">
          <h3>{at("mainNav.collaborations")}</h3>
          <div className="admin-bar-list">
            {["pending", "accepted", "moreInformation", "declined", "withdrawn", "cancelled", "ended"].map((st) => {
              const count = collabStatuses[st] || 0;
              const pct = portalState.collaborations.length
                ? Math.round((count / portalState.collaborations.length) * 100)
                : 0;
              return (
                <div className="admin-bar-row" key={st}>
                  <span>{at(`collab.status.${st}`)}</span>
                  <div className="admin-bar-track"><i style={{ width: `${pct}%` }} /></div>
                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

export function AuditLogsPage({
  portalState,
  globalSearch,
}: {
  portalState: AdminPortalState;
  globalSearch: string;
}) {
  const { t: at } = useTranslation("admin");
  const [search, setSearch] = useState(globalSearch);
  const [category, setCategory] = useState<string>("all");

  const query = (search || globalSearch).trim().toLowerCase();
  const visibleLogs = useMemo(() => {
    return portalState.auditLogs
      .filter((entry) => {
        const hay = `${entry.action} ${entry.actor} ${entry.targetName} ${entry.details || ""}`.toLowerCase();
        return hay.includes(query) && (category === "all" || entry.category === category);
      })
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [portalState.auditLogs, query, category]);

  const categories: AuditCategory[] = [
    "university",
    "university-admin",
    "user",
    "mentor",
    "scholarship",
    "collaboration",
    "protection",
    "communication",
    "auth",
  ];

  return (
    <div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">{at("roles.mainAdmin")}</span>
          <h2>{at("mainNav.auditLogs")}</h2>
          <p>{at("audit.subtitle")}</p>
        </div>
      </header>

      <p className="admin-demo-notice">
        <ShieldCheck size={15} />
        {at("audit.immutableNotice")}
      </p>

      <section className="panel admin-module-panel">
        <div className="admin-module-toolbar">
          <label className="admin-module-search">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={at("common.search")} />
          </label>
          <label className="admin-module-filter">
            <span>{at("scholarships.category")}</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">{at("common.all")}</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
          <strong className="admin-result-count">{visibleLogs.length}</strong>
        </div>

        {visibleLogs.length ? (
          <div className="admin-table-scroll">
            <table className="admin-management-table">
              <thead>
                <tr>
                  <th>{at("audit.action")}</th>
                  <th>{at("audit.actor")}</th>
                  <th>{at("audit.target")}</th>
                  <th>{at("audit.statusChange")}</th>
                  <th>{at("audit.dateTime")}</th>
                </tr>
              </thead>
              <tbody>
                {visibleLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <strong>{entry.action}</strong>
                      <small className="admin-table-sub">{entry.category}</small>
                    </td>
                    <td>{entry.actor}</td>
                    <td>
                      {entry.targetName}
                      {entry.details && <small className="admin-table-sub">{entry.details}</small>}
                    </td>
                    <td>
                      {entry.previousStatus || entry.newStatus ? (
                        <span className="admin-status-diff">
                          {entry.previousStatus ? <span className="admin-status-badge status-inactive">{entry.previousStatus}</span> : null}
                          {entry.previousStatus && entry.newStatus ? <ArrowRight size={11} /> : null}
                          {entry.newStatus ? <span className={`admin-status-badge status-${entry.newStatus}`}>{entry.newStatus}</span> : null}
                        </span>
                      ) : "—"}
                    </td>
                    <td>
                      {formatDate(entry.at, { month: "short", day: "numeric", year: "numeric" })}
                      <small className="admin-table-sub">{formatTime(entry.at)}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty-state">
            <History size={24} />
            <p>{at("common.noResults")}</p>
          </div>
        )}
      </section>
    </div>
  );
}

export function AdminSettingsPage({
  session,
  portalState,
  showToast,
}: {
  session: AdminSession;
  portalState: AdminPortalState;
  showToast: (message: string) => void;
}) {
  const { t: at, i18n } = useTranslation("admin");
  const currentLang = (i18n.resolvedLanguage || i18n.language).split("-")[0] as keyof typeof languageNames;
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [auditDigest, setAuditDigest] = useState(true);

  return (
    <div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">
            {session.tier === "main" ? at("roles.mainAdmin") : at("roles.universityAdmin")}
          </span>
          <h2>{at("mainNav.settings")}</h2>
          <p>{at("settings.subtitle")}</p>
        </div>
      </header>

      <div className="admin-analytics-grid">
        <section className="panel admin-module-panel">
          <h3>{at("settings.sessionInfo")}</h3>
          <dl className="admin-opportunity-detail-grid">
            <div><dt>{at("common.name")}</dt><dd>{session.name || session.email}</dd></div>
            <div><dt>{at("common.email")}</dt><dd>{session.email}</dd></div>
            <div><dt>{at("settings.role")}</dt><dd>{session.tier === "main" ? at("roles.mainAdmin") : at("roles.universityAdmin")}</dd></div>
            <div>
              <dt>{at("universities.name")}</dt>
              <dd>{session.tier === "main" ? at("settings.allUniversities") : getUniversityName(portalState.universities, session.universityId)}</dd>
            </div>
          </dl>
        </section>

        <section className="panel admin-module-panel">
          <h3>{at("settings.language")}</h3>
          <p className="admin-card-body-copy">{at("settings.languageHint")}</p>
          <select
            className="admin-settings-select"
            value={currentLang}
            onChange={(e) => {
              void changeLanguage(e.target.value as (typeof supportedLanguages)[number]);
              showToast(at("settings.languageUpdated"));
            }}
          >
            {supportedLanguages.map((code) => (
              <option key={code} value={code}>{languageNames[code]}</option>
            ))}
          </select>
        </section>

        <section className="panel admin-module-panel admin-span-two">
          <h3>{at("settings.preferences")}</h3>
          <label className="admin-toggle-row">
            <span>{at("settings.emailAlerts")}</span>
            <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} />
          </label>
          <label className="admin-toggle-row">
            <span>{at("settings.auditDigest")}</span>
            <input type="checkbox" checked={auditDigest} onChange={(e) => setAuditDigest(e.target.checked)} />
          </label>
          <p className="admin-demo-notice admin-form-spaced">
            <ShieldAlert size={15} />
            {at("settings.securityNotice")}
          </p>
        </section>
      </div>
    </div>
  );
}
