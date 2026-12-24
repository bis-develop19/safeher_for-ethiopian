import { useState, type FormEvent } from "react";
import {
  ArrowRight, Building2, CalendarDays, Handshake, MailPlus, ShieldAlert,
  Sparkles, Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate, formatNumber } from "@safeher/i18n";
import { StatCard } from "@safeher/ui/primitives";
import type { DemoAccount } from "@safeher/utils";
import type { AdminPortalState, AdminSection, AdminSession } from "../admin-types";
import { adminActorLabel, makeAdminId } from "../admin-store";

type Props = {
  portalState: AdminPortalState;
  accounts: DemoAccount[];
  session: AdminSession;
  onNavigate: (section: AdminSection) => void;
};

export function UniversityAdminDashboard({ portalState, accounts, session, onNavigate }: Props) {
  const { t: at } = useTranslation("admin");
  const university = portalState.universities.find((u) => u.id === session.universityId);

  if (!university) {
    return (
      <section className="panel admin-access-denied">
        <h2>{at("protection.accessDenied")}</h2>
        <p>{at("uniDashboard.noUniversityAssigned")}</p>
      </section>
    );
  }

  const totalUsers = accounts.filter(
    (a) => a.role === "user" && a.institution.toLowerCase() === university.name.toLowerCase(),
  ).length;
  const uniCollabs = portalState.collaborations.filter((c) => c.universityId === university.id);
  const activeCollabs = uniCollabs.filter((c) => c.status === "accepted");
  const pendingInvitations = uniCollabs.filter((c) => c.initiatedBy === "university" && c.status === "pending").length;
  const pendingRequests = uniCollabs.filter((c) => c.initiatedBy === "mentor" && c.status === "pending").length;
  const collaboratingMentors = new Set(activeCollabs.map((c) => c.mentorId)).size;
  const upcomingMeetings = portalState.meetings.filter((m) => m.universityId === university.id && m.status === "scheduled");

  return (
    <div className="page-stack">
      <section className="admin-welcome">
        <div>
          <span className="welcome-kicker">{university.code} · {at("roles.universityAdmin")}</span>
          <h2>{university.name}</h2>
          <p>{university.description || at("uniDashboard.subtitle")}</p>
        </div>
        <button className="button button-ghost-light" onClick={() => onNavigate("invite-mentor")}>
          {at("uniNav.inviteMentor")} <MailPlus size={16} />
        </button>
      </section>

      <p className="admin-demo-notice">
        <ShieldAlert size={15} />
        {at("uniDashboard.scopeNotice")}
      </p>

      <section className="stat-grid admin-stats admin-stats-seven">
        <StatCard label={at("uniDashboard.totalUsers")} value={formatNumber(totalUsers)} note={at("uniDashboard.affiliatedLearners")} icon={Users} trend={university.code} />
        <StatCard label={at("uniDashboard.mentorsCollaborating")} value={formatNumber(collaboratingMentors)} note={at("uniDashboard.activePartners")} icon={Handshake} trend={at("accounts.active")} />
        <StatCard label={at("uniDashboard.pendingInvitations")} value={formatNumber(pendingInvitations)} note={at("uniDashboard.sentByUni")} icon={MailPlus} trend={at("collab.status.pending")} />
        <StatCard label={at("uniDashboard.pendingRequests")} value={formatNumber(pendingRequests)} note={at("uniDashboard.fromMentors")} icon={Users} trend={at("collab.status.pending")} />
        <StatCard label={at("uniDashboard.activeCollaborations")} value={formatNumber(activeCollabs.length)} note={at("uniDashboard.approvedOnly")} icon={Handshake} trend={at("collab.status.accepted")} />
        <StatCard label={at("uniDashboard.upcomingMeetings")} value={formatNumber(upcomingMeetings.length)} note={at("uniDashboard.scheduled")} icon={CalendarDays} trend={at("uniNav.meetings")} />
        <StatCard label={at("uniDashboard.publishedActivities")} value={formatNumber(university.publishedActivitiesCount)} note={at("common.demoData")} icon={Sparkles} trend={at("accounts.active")} />
      </section>

      <div className="admin-chart-grid">
        <section className="panel">
          <div className="admin-activity-heading">
            <div>
              <span className="admin-module-eyebrow">{at("uniNav.universityProfile")}</span>
              <h3>{university.name}</h3>
            </div>
            <button className="admin-text-action" onClick={() => onNavigate("university-profile")}>
              {at("common.edit")} <ArrowRight size={14} />
            </button>
          </div>
          <dl className="admin-opportunity-detail-grid">
            <div><dt>{at("universities.location")}</dt><dd>{university.location} ({university.region})</dd></div>
            <div><dt>{at("common.status")}</dt><dd><span className={`admin-status-badge status-${university.status}`}>{at(`accounts.${university.status}`)}</span></dd></div>
            <div><dt>{at("universities.contactEmail")}</dt><dd>{university.contactEmail || "—"}</dd></div>
            <div><dt>{at("universities.contactPhone")}</dt><dd>{university.contactPhone || "—"}</dd></div>
          </dl>
        </section>

        <section className="panel">
          <div className="admin-activity-heading">
            <div>
              <span className="admin-module-eyebrow">{at("uniNav.meetings")}</span>
              <h3>{at("uniDashboard.upcomingMeetings")}</h3>
            </div>
            <button className="admin-text-action" onClick={() => onNavigate("meetings")}>
              {at("common.all")} <ArrowRight size={14} />
            </button>
          </div>
          {upcomingMeetings.length ? (
            <ul className="protection-audit-list">
              {upcomingMeetings.slice(0, 4).map((mtg) => (
                <li key={mtg.id}>
                  <span className="protection-audit-icon"><CalendarDays size={14} /></span>
                  <div>
                    <strong>{mtg.title}</strong>
                    <small>{mtg.mentorName} · {mtg.locationOrLink}</small>
                  </div>
                  <time>{formatDate(mtg.date, { month: "short", day: "numeric" })} · {mtg.time}</time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-empty-state compact"><p>{at("collab.noMeetings")}</p></div>
          )}
        </section>
      </div>

      <section className="admin-quick-actions">
        <button onClick={() => onNavigate("mentor-directory")}><Users size={18} /><span>{at("uniNav.mentorDirectory")}</span><ArrowRight size={15} /></button>
        <button onClick={() => onNavigate("mentor-requests")}><Handshake size={18} /><span>{at("uniNav.mentorRequests")}</span><ArrowRight size={15} /></button>
        <button onClick={() => onNavigate("messages")}><Building2 size={18} /><span>{at("uniNav.messages")}</span><ArrowRight size={15} /></button>
      </section>
    </div>
  );
}

type ProfileProps = {
  portalState: AdminPortalState;
  session: AdminSession;
  onUpdatePortal: (updater: (state: AdminPortalState) => AdminPortalState) => void;
  showToast: (message: string) => void;
};

export function UniversityProfilePage({ portalState, session, onUpdatePortal, showToast }: ProfileProps) {
  const { t: at } = useTranslation("admin");
  const actor = adminActorLabel(session);
  const university = portalState.universities.find((u) => u.id === session.universityId);
  const [description, setDescription] = useState(university?.description || "");
  const [contactEmail, setContactEmail] = useState(university?.contactEmail || "");
  const [contactPhone, setContactPhone] = useState(university?.contactPhone || "");
  const [website, setWebsite] = useState(university?.website || "");

  if (!university) {
    return (
      <section className="panel admin-access-denied">
        <h2>{at("protection.accessDenied")}</h2>
        <p>{at("uniDashboard.noUniversityAssigned")}</p>
      </section>
    );
  }

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const now = new Date().toISOString();
    onUpdatePortal((state) => ({
      ...state,
      universities: state.universities.map((u) =>
        u.id === university.id
          ? { ...u, description: description.trim(), contactEmail: contactEmail.trim(), contactPhone: contactPhone.trim(), website: website.trim(), updatedAt: now }
          : u,
      ),
      auditLogs: [
        {
          id: makeAdminId("audit"),
          category: "university",
          action: "University profile updated",
          actor,
          actorTier: session.tier,
          targetType: "university",
          targetId: university.id,
          targetName: university.name,
          universityId: university.id,
          at: now,
        },
        ...state.auditLogs,
      ],
    }));
    showToast(at("universities.updatedToast"));
  };

  return (
    <div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">{university.code}</span>
          <h2>{university.name}</h2>
          <p>{at("uniDashboard.profileSubtitle")}</p>
        </div>
        <span className={`admin-status-badge status-${university.status}`}>{at(`accounts.${university.status}`)}</span>
      </header>
      <section className="panel admin-module-panel">
        <form className="admin-scholarship-form" onSubmit={saveProfile}>
          <label className="admin-field">
            {at("universities.location")}
            <input value={university.location} readOnly />
          </label>
          <label className="admin-field">
            {at("universities.region")}
            <input value={university.region} readOnly />
          </label>
          <label className="admin-field">
            {at("universities.contactEmail")}
            <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </label>
          <label className="admin-field">
            {at("universities.contactPhone")}
            <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </label>
          <label className="admin-field admin-field-wide">
            {at("universities.website")}
            <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" />
          </label>
          <label className="admin-field admin-field-wide">
            {at("scholarships.description")}
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="admin-form-actions">
            <button className="button button-gold" type="submit">{at("common.save")}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
