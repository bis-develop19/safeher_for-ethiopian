import { useEffect, useMemo, useState } from "react";
import {
  Check, CircleUserRound, Clock3, Eye, Search, ShieldAlert, UserRoundCheck, X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@safeher/i18n";
import {
  readSafeherDemoState, safeherDemoStateEvent, updateSafeherDemoState,
  type DemoAccount, type DemoAccountRole, type DemoAccountStatus,
} from "@safeher/utils";

import type { AdminPortalState, AdminSession } from "./admin-types";
import { adminActorLabel } from "./admin-store";

type Props = {
  role: DemoAccountRole;
  showToast: (message: string) => void;
  portalState?: AdminPortalState;
  session?: AdminSession;
  onAudit?: (entry: {
    category: "user" | "mentor";
    action: string;
    targetId: string;
    targetName: string;
    previousStatus?: string;
    newStatus?: string;
    details?: string;
  }) => void;
};
type Action = "deactivate" | "suspend" | "activate" | "reactivate";
type Confirmation = { account: DemoAccount; action: Action } | null;

const makeId = () => `account-action-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const displayDate = (value: string, options: Intl.DateTimeFormatOptions) =>
  formatDate(new Date(`${value}T12:00:00`), options);

export function AccountManagement({ role, showToast, portalState, session, onAudit }: Props) {
  const { t } = useTranslation("admin");
  const [accounts, setAccounts] = useState(() => readSafeherDemoState().accounts);
  const [activity, setActivity] = useState(() => readSafeherDemoState().accountActivity);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [profile, setProfile] = useState<DemoAccount | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);

  useEffect(() => {
    const sync = () => {
      const state = readSafeherDemoState();
      setAccounts(state.accounts);
      setActivity(state.accountActivity);
    };
    window.addEventListener(safeherDemoStateEvent, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(safeherDemoStateEvent, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const title = role === "user" ? t("accounts.usersTitle") : t("accounts.mentorsTitle");
  const visibleAccounts = useMemo(() => accounts.filter((account) => {
    const matchesText = `${account.name} ${account.email} ${account.institution}`.toLowerCase().includes(search.toLowerCase());
    return account.role === role && matchesText && (filter === "all" || account.status === filter);
  }), [accounts, filter, role, search]);
  const roleActivity = activity.filter((item) => item.accountRole === role).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const startAction = (account: DemoAccount, action: Action) => {
    setConfirmation({ account, action });
    setReason("");
    setReasonError(false);
  };

  const applyAction = () => {
    if (!confirmation) return;
    if (confirmation.action === "deactivate" && !reason.trim()) {
      setReasonError(true);
      return;
    }

    const status: DemoAccountStatus = confirmation.action === "deactivate"
      ? "inactive"
      : confirmation.action === "suspend" ? "suspended" : "active";
    const action = status === "inactive" ? "deactivated" : status === "suspended" ? "suspended" : "activated";
    const next = updateSafeherDemoState((state) => ({
      ...state,
      accounts: state.accounts.map((item) => item.id === confirmation.account.id
        ? { ...item, status, deactivationReason: status === "inactive" ? reason.trim() : undefined }
        : item),
      accountActivity: [{
        id: makeId(),
        accountId: confirmation.account.id,
        accountName: confirmation.account.name,
        accountRole: confirmation.account.role,
        action,
        reason: status === "inactive" ? reason.trim() : status === "suspended" ? reason.trim() : "",
        createdAt: new Date().toISOString(),
      }, ...state.accountActivity],
    }));
    const actor = adminActorLabel(session || null);
    const previousStatus = confirmation.account.status;
    setAccounts(next.accounts);
    setActivity(next.accountActivity);
    setConfirmation(null);
    onAudit?.({
      category: role,
      action: `Account ${action}d by ${actor}`,
      targetId: confirmation.account.id,
      targetName: confirmation.account.name,
      previousStatus,
      newStatus: status,
      details: reason.trim() || undefined,
    });
    showToast(t("accounts.actionRecorded"));
  };

  const statusLabel = (status: DemoAccountStatus) => t(`accounts.${status}`);
  const actionLabel = (action: Action) => t(`common.${action}`);
  const activityLabel = (action: "activated" | "deactivated" | "suspended") => t(`accounts.${action}Log`);
  const accountAction = (account: DemoAccount) => account.status === "active"
    ? <><button className="admin-text-action" onClick={() => startAction(account, "deactivate")}>{t("common.deactivate")}</button><button className="admin-text-action danger" onClick={() => startAction(account, "suspend")}>{t("common.suspend")}</button></>
    : <button className="admin-text-action" onClick={() => startAction(account, account.status === "pending" ? "activate" : "reactivate")}><Check size={14} />{account.status === "pending" ? t("common.activate") : t("common.reactivate")}</button>;

  return <div className="admin-module-stack">
    <header className="admin-module-intro">
      <div><span className="admin-module-eyebrow">{t("accounts.title")}</span><h2>{title}</h2><p>{t("accounts.subtitle")}</p></div>
      <span className="admin-account-count"><CircleUserRound size={17} />{visibleAccounts.length}</span>
    </header>
    <p className="admin-demo-notice"><ShieldAlert size={15} />{t("accounts.demoWarning")}</p>
    <section className="panel admin-module-panel">
      <div className="admin-module-toolbar">
        <label className="admin-module-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("common.search")} /></label>
        <label className="admin-module-filter"><span>{t("accounts.selectStatus")}</span><select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">{t("common.all")}</option>
          {(["active", "inactive", "pending", "suspended"] as DemoAccountStatus[]).map((status) => <option value={status} key={status}>{statusLabel(status)}</option>)}
        </select></label>
      </div>
      <div className="admin-table-scroll"><table className="admin-management-table">
        <thead><tr><th>{t("common.name")}</th><th>{t("common.email")}</th><th>{t("common.university")}</th><th>{t("accounts.registrationDate")}</th><th>{t("common.status")}</th><th>{t("common.actions")}</th></tr></thead>
        <tbody>{visibleAccounts.map((account) => <tr key={account.id}>
          <td><span className="admin-person"><span className="admin-person-avatar">{account.name.split(/\s+/).map((part: string) => part[0]).slice(0, 2).join("")}</span><strong>{account.name}</strong></span></td>
          <td>{account.email}</td><td>{account.institution}</td><td>{displayDate(account.registrationDate, { month: "short", day: "numeric", year: "numeric" })}</td>
          <td><span className={`admin-status-badge status-${account.status}`}>{statusLabel(account.status)}</span></td>
          <td><div className="admin-account-actions"><button className="admin-icon-action" aria-label={`${t("accounts.profile")}: ${account.name}`} onClick={() => setProfile(account)}><Eye size={15} /></button>{accountAction(account)}</div></td>
        </tr>)}</tbody>
      </table></div>
      {!visibleAccounts.length && <div className="admin-empty-state"><Search size={24} /><p>{t("common.noResults")}</p></div>}
    </section>

    <section className="panel admin-module-panel admin-activity-panel">
      <header className="admin-activity-heading"><div><span className="admin-module-eyebrow">{t("accounts.activityLog")}</span><h3>{title}</h3></div><Clock3 size={18} /></header>
      {roleActivity.length ? <div className="admin-activity-list">{roleActivity.map((item) => <article className="admin-activity-row" key={item.id}>
        <span className={`admin-activity-icon status-${item.action === "activated" ? "active" : item.action === "deactivated" ? "inactive" : "suspended"}`}><UserRoundCheck size={16} /></span>
        <div><strong>{item.accountName}</strong><p>{activityLabel(item.action)}{item.reason ? ` · ${item.reason}` : ""}</p></div>
        <time dateTime={item.createdAt}>{formatDate(item.createdAt, { month: "short", day: "numeric", year: "numeric" })}</time>
      </article>)}</div> : <div className="admin-empty-state compact"><p>{t("accounts.noActivity")}</p></div>}
    </section>

    {profile && <div className="admin-modal-backdrop"><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="account-profile-title">
      <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{title}</span><h2 id="account-profile-title">{t("accounts.profile")}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setProfile(null)}><X size={18} /></button></header>
      <div className="admin-profile-card"><span className="admin-person-avatar large">{profile.name.split(/\s+/).map((part: string) => part[0]).slice(0, 2).join("")}</span><div><h3>{profile.name}</h3><span className={`admin-status-badge status-${profile.status}`}>{statusLabel(profile.status)}</span></div></div>
      <dl className="admin-profile-details"><div><dt>{t("common.email")}</dt><dd>{profile.email}</dd></div><div><dt>{t("common.university")}</dt><dd>{profile.institution}</dd></div><div><dt>{t("accounts.registrationDate")}</dt><dd>{displayDate(profile.registrationDate, { month: "long", day: "numeric", year: "numeric" })}</dd></div>{role === "mentor" && portalState?.mentorMeta[profile.id] && <><div><dt>{t("collab.expertise")}</dt><dd>{portalState.mentorMeta[profile.id].expertise}</dd></div><div><dt>{t("collab.subjects")}</dt><dd>{portalState.mentorMeta[profile.id].subjects}</dd></div><div><dt>{t("collab.qualifications")}</dt><dd>{portalState.mentorMeta[profile.id].qualifications}</dd></div><div><dt>{t("collab.experience")}</dt><dd>{portalState.mentorMeta[profile.id].experienceYears} yrs</dd></div><div className="wide"><dt>{t("mainNav.collaborations")}</dt><dd>{portalState.collaborations.filter((c) => c.mentorId === profile.id).length} {t("collab.records")}</dd></div></>}{profile.deactivationReason && <div className="wide"><dt>{t("accounts.reason")}</dt><dd>{profile.deactivationReason}</dd></div>}</dl>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setProfile(null)}>{t("common.close")}</button></footer>
    </section></div>}

    {confirmation && <div className="admin-modal-backdrop"><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="account-action-title">
      <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{title}</span><h2 id="account-action-title">{confirmation.action === "deactivate" ? t("accounts.deactivateTitle") : confirmation.action === "suspend" ? t("accounts.suspendTitle") : actionLabel(confirmation.action)}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setConfirmation(null)}><X size={18} /></button></header>
      <p>{confirmation.action === "deactivate" ? t("accounts.deactivateBody") : t("accounts.demoWarning")}</p><strong>{confirmation.account.name}</strong>
      {(confirmation.action === "deactivate" || confirmation.action === "suspend") && <label className="admin-field admin-field-wide">{t("accounts.reason")}<textarea rows={3} value={reason} onChange={(event) => { setReason(event.target.value); setReasonError(false); }} placeholder={t("accounts.reasonPlaceholder")} required={confirmation.action === "deactivate"} />{confirmation.action === "deactivate" && <small>{t("accounts.reasonHelp")}</small>}</label>}
      {reasonError && <p className="admin-field-error">{t("common.required")}</p>}
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setConfirmation(null)}>{t("common.cancel")}</button><button className={`button ${confirmation.action === "deactivate" || confirmation.action === "suspend" ? "button-danger" : "button-gold"}`} onClick={applyAction}>{t("common.confirm")} · {actionLabel(confirmation.action)}</button></footer>
    </section></div>}
  </div>;
}
