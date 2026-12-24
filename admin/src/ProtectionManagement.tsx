import { useState } from "react";
import { Eye, FileText, ShieldCheck, X } from "lucide-react";
import { formatDate } from "@safeher/i18n";
import { useTranslation } from "react-i18next";

type ProtectionStatus = "new" | "underReview" | "inProgress" | "resolved" | "closed";
type ProtectionPriority = "urgent" | "high" | "normal";

type ProtectionReport = {
  id: string;
  submittedAt: string;
  category: string;
  priority: ProtectionPriority;
  status: ProtectionStatus;
  officer: string;
  description: string;
  supportingInfo: string;
  notes: string[];
};

type AuditEntry = { id: number; actor: string; action: string; reportId: string; at: string };
type ProposedChange = { reportId: string; action: "status" | "officer" | "note"; value: string };

const initialReports: ProtectionReport[] = [
  {
    id: "SH-DEMO-241",
    submittedAt: "2026-12-19",
    category: "Safety planning",
    priority: "urgent",
    status: "new",
    officer: "Unassigned",
    description: "Synthetic demonstration report. A user requested a confidential safety-planning follow-up.",
    supportingInfo: "Synthetic data only. No attachments or real personal information are included.",
    notes: [],
  },
  {
    id: "SH-DEMO-238",
    submittedAt: "2026-12-17",
    category: "Wellbeing support",
    priority: "high",
    status: "underReview",
    officer: "Desta Bekele",
    description: "Synthetic demonstration report requesting a wellbeing-support referral.",
    supportingInfo: "Synthetic data only. No attachments or real personal information are included.",
    notes: ["Demo follow-up: referral options are being reviewed."],
  },
  {
    id: "SH-DEMO-232",
    submittedAt: "2026-12-14",
    category: "Trusted referral",
    priority: "normal",
    status: "inProgress",
    officer: "Hana Bekele",
    description: "Synthetic demonstration report requesting information about a trusted referral.",
    supportingInfo: "Synthetic data only. No attachments or real personal information are included.",
    notes: [],
  },
  {
    id: "SH-DEMO-227",
    submittedAt: "2026-12-11",
    category: "Academic support",
    priority: "normal",
    status: "resolved",
    officer: "Rahel Girma",
    description: "Synthetic demonstration report requesting academic-support information.",
    supportingInfo: "Synthetic data only. No attachments or real personal information are included.",
    notes: ["Demo follow-up: requested resource information was shared."],
  },
];

const authorizedOfficers = ["Desta Bekele", "Hana Bekele", "Rahel Girma"];

function actorName() {
  return window.sessionStorage.getItem("safeher-demo-email") || "Admin demo account";
}

export function ProtectionManagement({
  showToast,
  onAudit,
}: {
  showToast: (message: string) => void;
  onAudit?: (entry: {
    category: "protection";
    action: string;
    targetId: string;
    targetName: string;
    previousStatus?: string;
    newStatus?: string;
  }) => void;
}) {
  const { t } = useTranslation("admin");
  const [reports, setReports] = useState(initialReports);
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [followUp, setFollowUp] = useState("");
  const [change, setChange] = useState<ProposedChange | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>(() => [{
    id: 1,
    actor: actorName(),
    action: t("protection.listViewed"),
    reportId: "—",
    at: new Date().toISOString(),
  }]);

  if (window.sessionStorage.getItem("safeher-demo-role") !== "admin") {
    return <section className="panel admin-access-denied"><h2>{t("protection.accessDenied")}</h2><p>{t("protection.accessDeniedText")}</p></section>;
  }

  const categories = Array.from(new Set(reports.map((r) => r.category)));
  const visibleReports = reports.filter((r) =>
    (statusFilter === "all" || r.status === statusFilter)
    && (categoryFilter === "all" || r.category === categoryFilter),
  );
  const selectedReport = reports.find((report) => report.id === selectedId);
  const recordAudit = (action: string, reportId: string) => {
    setAudit((entries) => [{
      id: Date.now(),
      actor: actorName(),
      action,
      reportId,
      at: new Date().toISOString(),
    }, ...entries]);
  };
  const openReport = (report: ProtectionReport) => {
    setSelectedId(report.id);
    setFollowUp("");
    recordAudit(t("protection.reportViewed"), report.id);
  };
  const propose = (reportId: string, action: ProposedChange["action"], value: string) => {
    if (value) setChange({ reportId, action, value });
  };
  const confirmChange = () => {
    if (!change) return;
    const report = reports.find((item) => item.id === change.reportId);
    if (!report) return;

    if (change.action === "status") {
      setReports((items) => items.map((item) => item.id === report.id ? { ...item, status: change.value as ProtectionStatus } : item));
      recordAudit(t("protection.statusChanged", { status: t(`protection.status.${change.value}`) }), report.id);
      onAudit?.({
        category: "protection",
        action: "Protection report status updated",
        targetId: report.id,
        targetName: report.id,
        previousStatus: report.status,
        newStatus: change.value,
      });
    } else if (change.action === "officer") {
      setReports((items) => items.map((item) => item.id === report.id ? { ...item, officer: change.value } : item));
      recordAudit(t("protection.officerAssigned", { officer: change.value }), report.id);
      onAudit?.({
        category: "protection",
        action: `Protection officer assigned (${change.value})`,
        targetId: report.id,
        targetName: report.id,
      });
    } else {
      const note = change.value.trim();
      if (!note) return;
      setReports((items) => items.map((item) => item.id === report.id
        ? { ...item, notes: [...item.notes, `${new Date().toLocaleString()}: ${note}`] }
        : item));
      setFollowUp("");
      recordAudit(t("protection.followUpRecorded"), report.id);
      onAudit?.({
        category: "protection",
        action: "Protection follow-up recorded (note withheld for privacy)",
        targetId: report.id,
        targetName: report.id,
      });
    }

    setChange(null);
    showToast(t("protection.changeSaved"));
  };

  const statusTotals = (status: ProtectionStatus) => reports.filter((report) => report.status === status).length;
  const statItems = [
    { key: "totalReports", value: reports.length, tone: "total" },
    { key: "newReports", value: statusTotals("new"), tone: "pending" },
    { key: "underReview", value: statusTotals("underReview"), tone: "review" },
    { key: "inProgress", value: statusTotals("inProgress"), tone: "progress" },
    { key: "resolvedReports", value: statusTotals("resolved"), tone: "resolved" },
    { key: "closedReports", value: statusTotals("closed"), tone: "closed" },
  ];

  return <div className="admin-module-stack protection-workspace">
    <header className="admin-module-intro">
      <div><span className="admin-module-eyebrow">{t("common.demoData")}</span><h2>{t("protection.title")}</h2><p>{t("protection.subtitle")}</p></div>
      <span className="protection-admin-badge"><ShieldCheck size={16} />{t("protection.adminOnly")}</span>
    </header>
    <p className="admin-demo-notice"><ShieldCheck size={15} />{t("protection.syntheticNotice")}</p>

    <section className="protection-stat-grid" aria-label={t("protection.overview")}>
      {statItems.map((item) => <article className={`protection-stat protection-stat-${item.tone}`} key={item.key}><span>{t(`protection.${item.key}`)}</span><strong>{item.value}</strong></article>)}
    </section>

    <section className="panel admin-module-panel">
      <header className="protection-section-heading"><div><span className="admin-module-eyebrow">{t("protection.userSubmissions")}</span><h3>{t("protection.reports")}</h3></div><span className="admin-result-count">{visibleReports.length} {t("protection.records")}</span></header>
      <div className="admin-module-toolbar">
        <label className="admin-module-filter"><span>{t("common.status")}</span>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">{t("common.all")}</option>
            {(["new", "underReview", "inProgress", "resolved", "closed"] as ProtectionStatus[]).map((st) => (
              <option key={st} value={st}>{t(`protection.status.${st}`)}</option>
            ))}
          </select>
        </label>
        <label className="admin-module-filter"><span>{t("protection.category")}</span>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="all">{t("common.all")}</option>
            {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </label>
      </div>
      <div className="admin-table-scroll">
        <table className="admin-management-table protection-table">
          <thead><tr>
            <th>{t("protection.reportId")}</th><th>{t("protection.submissionDate")}</th><th>{t("protection.category")}</th>
            <th>{t("protection.priorityLabel")}</th><th>{t("common.status")}</th><th>{t("protection.assignedOfficer")}</th><th>{t("common.actions")}</th>
          </tr></thead>
          <tbody>{visibleReports.map((report) => <tr key={report.id}>
            <td><strong className="protection-report-id">{report.id}</strong></td>
            <td>{formatDate(new Date(`${report.submittedAt}T12:00:00`), { month: "short", day: "numeric", year: "numeric" })}</td>
            <td>{report.category}</td>
            <td><span className={`protection-priority priority-${report.priority}`}>{t(`protection.priority.${report.priority}`)}</span></td>
            <td><span className={`admin-status-badge protection-status status-${report.status}`}>{t(`protection.status.${report.status}`)}</span></td>
            <td>{report.officer}</td>
            <td><button className="protection-view-button" onClick={() => openReport(report)}><Eye size={14} />{t("protection.viewDetails")}</button></td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>

    <section className="panel protection-audit-panel">
      <header className="protection-section-heading"><div><span className="admin-module-eyebrow">{t("protection.auditEyebrow")}</span><h3>{t("protection.auditLog")}</h3></div><ShieldCheck size={17} /></header>
      <ul className="protection-audit-list">{audit.slice(0, 8).map((entry) => <li key={entry.id}>
        <span className="protection-audit-icon"><FileText size={14} /></span><div><strong>{entry.action}</strong><small>{entry.actor} · {entry.reportId}</small></div>
        <time>{new Date(entry.at).toLocaleString()}</time>
      </li>)}</ul>
    </section>

    {selectedReport && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(""); }}>
      <section className="admin-modal protection-detail-modal" role="dialog" aria-modal="true" aria-labelledby="protection-detail-title">
        <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{t("protection.confidentialDetails")}</span><h2 id="protection-detail-title">{selectedReport.id}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setSelectedId("")}><X size={18} /></button></header>
        <div className="protection-detail-grid">
          <div><span>{t("protection.category")}</span><strong>{selectedReport.category}</strong></div>
          <div><span>{t("protection.submissionDate")}</span><strong>{formatDate(new Date(`${selectedReport.submittedAt}T12:00:00`), { month: "long", day: "numeric", year: "numeric" })}</strong></div>
          <div><span>{t("common.status")}</span><strong>{t(`protection.status.${selectedReport.status}`)}</strong></div>
          <div><span>{t("protection.priorityLabel")}</span><strong>{t(`protection.priority.${selectedReport.priority}`)}</strong></div>
          <div><span>{t("protection.assignedOfficer")}</span><strong>{selectedReport.officer}</strong></div>
          <div className="protection-detail-wide"><span>{t("protection.description")}</span><p>{selectedReport.description}</p></div>
          <div className="protection-detail-wide"><span>{t("protection.supportingInfo")}</span><p>{selectedReport.supportingInfo}</p></div>
          <div className="protection-detail-wide"><span>{t("protection.internalNotes")}</span>
            {selectedReport.notes.length ? <ul>{selectedReport.notes.map((note, index) => <li key={`${selectedReport.id}-note-${index}`}>{note}</li>)}</ul> : <p>{t("protection.noNotes")}</p>}
          </div>
        </div>
        <div className="protection-controls">
          <label className="admin-field">{t("protection.updateStatus")}<select value={selectedReport.status} onChange={(event) => propose(selectedReport.id, "status", event.target.value)}>
            <option value="new">{t("protection.status.new")}</option>
            <option value="underReview">{t("protection.status.underReview")}</option>
            <option value="inProgress">{t("protection.status.inProgress")}</option>
            <option value="resolved">{t("protection.status.resolved")}</option>
            <option value="closed">{t("protection.status.closed")}</option>
          </select></label>
          <label className="admin-field">{t("protection.assignOfficer")}<select value={selectedReport.officer} onChange={(event) => propose(selectedReport.id, "officer", event.target.value)}>
            <option value="Unassigned">{t("protection.unassigned")}</option>{authorizedOfficers.map((officer) => <option key={officer} value={officer}>{officer}</option>)}
          </select></label>
          {selectedReport.status === "new" && <button className="button button-outline protection-review-button" onClick={() => propose(selectedReport.id, "status", "underReview")}>{t("protection.reviewReport")}</button>}
          <label className="admin-field protection-note-field">{t("protection.recordFollowUp")}<textarea value={followUp} onChange={(event) => setFollowUp(event.target.value)} rows={3} placeholder={t("protection.followUpPlaceholder")} /></label>
          <div className="protection-note-actions"><button className="button button-gold" disabled={!followUp.trim()} onClick={() => propose(selectedReport.id, "note", followUp)}>{t("protection.saveFollowUp")}</button></div>
        </div>
        <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setSelectedId("")}>{t("common.close")}</button></footer>
      </section>
    </div>}

    {change && <div className="admin-modal-backdrop"><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="protection-confirm-title">
      <header className="admin-modal-header"><h2 id="protection-confirm-title">{t("protection.confirmTitle")}</h2><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setChange(null)}><X size={18} /></button></header>
      <p>{t("protection.confirmChange", { reportId: change.reportId, change: change.action === "status" ? t(`protection.status.${change.value}`) : change.value })}</p>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setChange(null)}>{t("common.cancel")}</button><button className="button button-gold" onClick={confirmChange}>{t("common.confirm")}</button></footer>
    </section></div>}
  </div>;
}
