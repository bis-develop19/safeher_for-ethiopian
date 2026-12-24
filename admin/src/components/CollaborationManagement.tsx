import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays, Check, Clock3, FileText, Handshake, MessageCircle, Plus, Search,
  Send, ShieldAlert, Star, Users, X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate, formatNumber } from "@safeher/i18n";
import type { DemoAccount } from "@safeher/utils";
import type {
  AdminPortalState,
  AdminSession,
  CollaborationMeeting,
  CollaborationRecord,
  CollaborationStatus,
} from "../admin-types";
import { adminActorLabel, getUniversityName, makeAdminId } from "../admin-store";

export type CollaborationViewMode =
  | "main-overview"
  | "mentor-directory"
  | "invite-mentor"
  | "mentor-requests"
  | "my-collaborations"
  | "meetings"
  | "mentor-performance"
  | "collaboration-reports";

type Props = {
  mode: CollaborationViewMode;
  portalState: AdminPortalState;
  accounts: DemoAccount[];
  session: AdminSession;
  globalSearch: string;
  onUpdatePortal: (updater: (state: AdminPortalState) => AdminPortalState) => void;
  onOpenMessages?: (collaborationId: string) => void;
  showToast: (message: string) => void;
};

type WorkspaceTab =
  | "tutorials"
  | "materials"
  | "sessions"
  | "progress"
  | "evaluation"
  | "history";

const allStatuses: CollaborationStatus[] = [
  "pending",
  "accepted",
  "declined",
  "moreInformation",
  "withdrawn",
  "cancelled",
  "ended",
];

export function CollaborationManagement({
  mode,
  portalState,
  accounts,
  session,
  globalSearch,
  onUpdatePortal,
  onOpenMessages,
  showToast,
}: Props) {
  const { t: at } = useTranslation("admin");
  const actor = adminActorLabel(session);
  const universityId = session.tier === "university" ? session.universityId : undefined;
  const assignedUniName = getUniversityName(portalState.universities, universityId);

  const [search, setSearch] = useState(globalSearch);
  const [statusFilter, setStatusFilter] = useState("all");
  const [universityFilter, setUniversityFilter] = useState("all");
  const [selectedCollabId, setSelectedCollabId] = useState("");
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("tutorials");
  const [newWorkspaceItem, setNewWorkspaceItem] = useState("");
  const [progressNoteDraft, setProgressNoteDraft] = useState("");
  const [evalNoteDraft, setEvalNoteDraft] = useState("");
  const [evalRatingDraft, setEvalRatingDraft] = useState(5);

  const [inviteMentorId, setInviteMentorId] = useState("");
  const [invitePurpose, setInvitePurpose] = useState("");
  const [inviteArea, setInviteArea] = useState("");
  const [inviteSchedule, setInviteSchedule] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteError, setInviteError] = useState("");

  const [statusModal, setStatusModal] = useState<{ collab: CollaborationRecord; nextStatus: CollaborationStatus } | null>(null);
  const [statusNote, setStatusNote] = useState("");

  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [meetingCollabId, setMeetingCollabId] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("2026-12-30");
  const [meetingTime, setMeetingTime] = useState("15:00");
  const [meetingDuration, setMeetingDuration] = useState(60);
  const [meetingLocation, setMeetingLocation] = useState("");
  const [meetingAgenda, setMeetingAgenda] = useState("");

  const query = (search || globalSearch).trim().toLowerCase();
  const mentors = useMemo(
    () => accounts.filter((account) => account.role === "mentor"),
    [accounts],
  );

  const scopedCollaborations = useMemo(() => {
    const base = mode === "main-overview"
      ? portalState.collaborations
      : portalState.collaborations.filter((c) => c.universityId === universityId);
    return base
      .filter((c) => {
        const uniName = getUniversityName(portalState.universities, c.universityId);
        const matchesText = `${c.mentorName} ${c.teachingArea} ${c.purpose} ${uniName}`.toLowerCase().includes(query);
        const matchesStatus = statusFilter === "all" || c.status === statusFilter;
        const matchesUni = mode !== "main-overview" || universityFilter === "all" || c.universityId === universityFilter;
        if (mode === "mentor-requests") {
          return matchesText && c.initiatedBy === "mentor" && matchesStatus && matchesUni;
        }
        return matchesText && matchesStatus && matchesUni;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [mode, portalState.collaborations, portalState.universities, query, statusFilter, universityFilter, universityId]);

  const scopedMeetings = useMemo(() => {
    return portalState.meetings
      .filter((m) => (mode === "main-overview" ? true : m.universityId === universityId))
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  }, [mode, portalState.meetings, universityId]);

  const selectedCollab = portalState.collaborations.find(
    (c) => c.id === selectedCollabId && (mode === "main-overview" || c.universityId === universityId),
  );

  const activeCollabsForUni = portalState.collaborations.filter(
    (c) => c.universityId === universityId && c.status === "accepted",
  );

  const openWorkspace = (collab: CollaborationRecord) => {
    setSelectedCollabId(collab.id);
    setWorkspaceTab("tutorials");
    setNewWorkspaceItem("");
    setProgressNoteDraft(collab.studentProgressNote);
    setEvalNoteDraft(collab.evaluationNote);
    setEvalRatingDraft(collab.evaluationRating || 5);
  };

  const applyStatusChange = () => {
    if (!statusModal) return;
    const { collab, nextStatus } = statusModal;
    const now = new Date().toISOString();
    onUpdatePortal((state) => ({
      ...state,
      collaborations: state.collaborations.map((item) => {
        if (item.id !== collab.id) return item;
        return {
          ...item,
          status: nextStatus,
          updatedAt: now,
          history: [
            {
              id: makeAdminId("ch"),
              actor,
              action: `Status updated to ${nextStatus}`,
              fromStatus: item.status,
              toStatus: nextStatus,
              note: statusNote.trim() || undefined,
              at: now,
            },
            ...item.history,
          ],
        };
      }),
      notifications: [
        {
          id: makeAdminId("notif"),
          scope: "university",
          universityId: collab.universityId,
          kind: "mentor-request",
          title: `${collab.mentorName} — ${at(`collab.status.${nextStatus}`)}`,
          body: statusNote.trim() || collab.purpose,
          createdAt: now,
          read: false,
        },
        ...state.notifications,
      ],
      auditLogs: [
        {
          id: makeAdminId("audit"),
          category: "collaboration",
          action: `Collaboration ${nextStatus}`,
          actor,
          actorTier: session.tier,
          targetType: "collaboration",
          targetId: collab.id,
          targetName: `${collab.mentorName} ↔ ${getUniversityName(state.universities, collab.universityId)}`,
          universityId: collab.universityId,
          previousStatus: collab.status,
          newStatus: nextStatus,
          details: statusNote.trim() || undefined,
          at: now,
        },
        ...state.auditLogs,
      ],
    }));
    setStatusModal(null);
    setStatusNote("");
    showToast(at("collab.statusUpdatedToast"));
  };

  const submitInvitation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setInviteError("");
    if (!universityId) {
      setInviteError(at("auth.selectUniversityRequired"));
      return;
    }
    const targetMentor = mentors.find((m) => m.id === inviteMentorId);
    if (!targetMentor || !invitePurpose.trim() || !inviteArea.trim() || !inviteSchedule.trim()) {
      setInviteError(at("universities.requiredFields"));
      return;
    }
    const now = new Date().toISOString();
    const record: CollaborationRecord = {
      id: makeAdminId("collab"),
      universityId,
      mentorId: targetMentor.id,
      mentorName: targetMentor.name,
      initiatedBy: "university",
      purpose: invitePurpose.trim(),
      teachingArea: inviteArea.trim(),
      proposedSchedule: inviteSchedule.trim(),
      supportOffered: portalState.mentorMeta[targetMentor.id]?.expertise || "",
      availability: portalState.mentorMeta[targetMentor.id]?.availability || "",
      message: inviteMessage.trim(),
      status: "pending",
      createdAt: now,
      updatedAt: now,
      tutorialPlans: [],
      learningMaterials: [],
      sessionsSummary: [],
      studentProgressNote: "",
      evaluationNote: "",
      history: [
        {
          id: makeAdminId("ch"),
          actor,
          action: "University sent mentor collaboration invitation",
          toStatus: "pending",
          note: inviteMessage.trim() || undefined,
          at: now,
        },
      ],
    };

    onUpdatePortal((state) => ({
      ...state,
      collaborations: [record, ...state.collaborations],
      notifications: [
        {
          id: makeAdminId("notif"),
          scope: "university",
          universityId,
          kind: "invitation",
          title: at("collab.invitationSentTitle"),
          body: `${targetMentor.name} — ${record.teachingArea}`,
          createdAt: now,
          read: false,
        },
        ...state.notifications,
      ],
      auditLogs: [
        {
          id: makeAdminId("audit"),
          category: "collaboration",
          action: "Mentor invitation sent",
          actor,
          actorTier: session.tier,
          targetType: "collaboration",
          targetId: record.id,
          targetName: `${targetMentor.name} ↔ ${assignedUniName}`,
          universityId,
          newStatus: "pending",
          details: record.purpose,
          at: now,
        },
        ...state.auditLogs,
      ],
    }));

    setInvitePurpose("");
    setInviteArea("");
    setInviteSchedule("");
    setInviteMessage("");
    showToast(at("collab.invitationSentToast"));
  };

  const addWorkspaceListItem = (field: "tutorialPlans" | "learningMaterials" | "sessionsSummary") => {
    if (!selectedCollab || !newWorkspaceItem.trim()) return;
    const text = newWorkspaceItem.trim();
    const now = new Date().toISOString();
    onUpdatePortal((state) => ({
      ...state,
      collaborations: state.collaborations.map((item) =>
        item.id === selectedCollab.id
          ? {
            ...item,
            [field]: [...item[field], text],
            updatedAt: now,
            history: [
              { id: makeAdminId("ch"), actor, action: `Added ${field} entry`, note: text, at: now },
              ...item.history,
            ],
          }
          : item,
      ),
    }));
    setNewWorkspaceItem("");
    showToast(at("common.save"));
  };

  const saveWorkspaceNote = (field: "studentProgressNote" | "evaluationNote", value: string, rating?: number) => {
    if (!selectedCollab) return;
    const now = new Date().toISOString();
    onUpdatePortal((state) => ({
      ...state,
      collaborations: state.collaborations.map((item) =>
        item.id === selectedCollab.id
          ? {
            ...item,
            [field]: value.trim(),
            ...(rating !== undefined ? { evaluationRating: rating } : {}),
            updatedAt: now,
            history: [
              { id: makeAdminId("ch"), actor, action: `Updated ${field}`, at: now },
              ...item.history,
            ],
          }
          : item,
      ),
    }));
    showToast(at("common.save"));
  };

  const createMeeting = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const collab = activeCollabsForUni.find((c) => c.id === meetingCollabId);
    if (!collab || !meetingTitle.trim() || !meetingDate || !meetingTime) return;
    const now = new Date().toISOString();
    const meeting: CollaborationMeeting = {
      id: makeAdminId("mtg"),
      collaborationId: collab.id,
      universityId: collab.universityId,
      mentorId: collab.mentorId,
      mentorName: collab.mentorName,
      title: meetingTitle.trim(),
      date: meetingDate,
      time: meetingTime,
      durationMinutes: meetingDuration,
      locationOrLink: meetingLocation.trim() || "Online / TBD",
      agenda: meetingAgenda.trim(),
      status: "scheduled",
      createdAt: now,
    };
    onUpdatePortal((state) => ({
      ...state,
      meetings: [meeting, ...state.meetings],
      notifications: [
        {
          id: makeAdminId("notif"),
          scope: "university",
          universityId: collab.universityId,
          kind: "meeting",
          title: at("collab.meetingScheduledTitle"),
          body: `${meeting.title} with ${meeting.mentorName} (${meeting.date} ${meeting.time})`,
          createdAt: now,
          read: false,
        },
        ...state.notifications,
      ],
      auditLogs: [
        {
          id: makeAdminId("audit"),
          category: "collaboration",
          action: "Meeting scheduled",
          actor,
          actorTier: session.tier,
          targetType: "meeting",
          targetId: meeting.id,
          targetName: `${meeting.title} (${meeting.mentorName})`,
          universityId: collab.universityId,
          newStatus: "scheduled",
          at: now,
        },
        ...state.auditLogs,
      ],
    }));
    setMeetingModalOpen(false);
    setMeetingTitle("");
    setMeetingAgenda("");
    setMeetingLocation("");
    showToast(at("collab.meetingScheduledToast"));
  };

  const updateMeetingStatus = (meeting: CollaborationMeeting, status: CollaborationMeeting["status"]) => {
    onUpdatePortal((state) => ({
      ...state,
      meetings: state.meetings.map((m) => (m.id === meeting.id ? { ...m, status } : m)),
    }));
    showToast(at("collab.statusUpdatedToast"));
  };

  const headingForMode = () => {
    switch (mode) {
      case "main-overview": return { title: at("collab.mainTitle"), sub: at("collab.mainSubtitle") };
      case "mentor-directory": return { title: at("uniNav.mentorDirectory"), sub: at("collab.directorySubtitle") };
      case "invite-mentor": return { title: at("uniNav.inviteMentor"), sub: at("collab.inviteSubtitle") };
      case "mentor-requests": return { title: at("uniNav.mentorRequests"), sub: at("collab.requestsSubtitle") };
      case "my-collaborations": return { title: at("uniNav.myCollaborations"), sub: at("collab.mySubtitle") };
      case "meetings": return { title: at("uniNav.meetings"), sub: at("collab.meetingsSubtitle") };
      case "mentor-performance": return { title: at("uniNav.mentorPerformance"), sub: at("collab.performanceSubtitle") };
      case "collaboration-reports": return { title: at("uniNav.collaborationReports"), sub: at("collab.reportsSubtitle") };
    }
  };

  const heading = headingForMode();

  return (
    <div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">
            {mode === "main-overview" ? at("roles.mainAdmin") : assignedUniName}
          </span>
          <h2>{heading.title}</h2>
          <p>{heading.sub}</p>
        </div>
        {mode === "meetings" && (
          <button
            className="button button-gold"
            disabled={!activeCollabsForUni.length}
            onClick={() => {
              setMeetingCollabId(activeCollabsForUni[0]?.id || "");
              setMeetingModalOpen(true);
            }}
          >
            <Plus size={16} />
            {at("collab.scheduleMeeting")}
          </button>
        )}
      </header>

      <p className="admin-demo-notice">
        <ShieldAlert size={15} />
        {at("collab.demoNotice")}
      </p>

      {mode === "mentor-directory" && (
        <section className="panel admin-module-panel">
          <div className="admin-module-toolbar">
            <label className="admin-module-search">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={at("common.search")} />
            </label>
          </div>
          <div className="admin-scholarship-grid">
            {mentors
              .filter((m) => {
                const meta = portalState.mentorMeta[m.id];
                const hay = `${m.name} ${m.email} ${meta?.expertise || ""} ${meta?.subjects || ""} ${meta?.qualifications || ""}`.toLowerCase();
                return hay.includes(query);
              })
              .map((mentor) => {
                const meta = portalState.mentorMeta[mentor.id];
                const existing = portalState.collaborations.find(
                  (c) => c.universityId === universityId && c.mentorId === mentor.id && (c.status === "accepted" || c.status === "pending"),
                );
                return (
                  <article className="panel admin-mentor-card" key={mentor.id}>
                    <div className="admin-scholarship-card-heading">
                      <span className="admin-person">
                        <span className="admin-person-avatar">
                          {mentor.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("")}
                        </span>
                        <span>
                          <strong>{mentor.name}</strong>
                          <small className="admin-table-sub">{meta?.qualifications || mentor.institution}</small>
                        </span>
                      </span>
                      <span className={`admin-status-badge status-${mentor.status}`}>{at(`accounts.${mentor.status}`)}</span>
                    </div>
                    <p className="admin-card-body-copy">{meta?.bio || at("collab.noMentorBio")}</p>
                    <dl className="admin-compact-kv">
                      <div><dt>{at("collab.expertise")}</dt><dd>{meta?.expertise || "—"}</dd></div>
                      <div><dt>{at("collab.subjects")}</dt><dd>{meta?.subjects || "—"}</dd></div>
                      <div><dt>{at("collab.experience")}</dt><dd>{meta ? `${meta.experienceYears} yrs` : "—"}</dd></div>
                      <div><dt>{at("collab.availability")}</dt><dd>{meta?.availability || "—"}</dd></div>
                    </dl>
                    <div className="admin-form-actions">
                      {existing ? (
                        <span className={`admin-status-badge status-${existing.status}`}>
                          {at(`collab.status.${existing.status}`)}
                        </span>
                      ) : (
                        <button
                          className="button button-gold"
                          onClick={() => {
                            setInviteMentorId(mentor.id);
                            setInviteArea(meta?.expertise || "");
                            setInviteSchedule(meta?.availability || "");
                            showToast(at("collab.mentorSelectedToast"));
                          }}
                        >
                          <Send size={14} />
                          {at("uniNav.inviteMentor")}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
          </div>
          {inviteMentorId && (
            <div className="admin-inline-invite-drawer">
              <h3>{at("uniNav.inviteMentor")}: {mentors.find((m) => m.id === inviteMentorId)?.name}</h3>
              <form className="admin-scholarship-form" onSubmit={submitInvitation} noValidate>
                <label className="admin-field">
                  {at("collab.purpose")}
                  <input value={invitePurpose} onChange={(e) => setInvitePurpose(e.target.value)} required />
                </label>
                <label className="admin-field">
                  {at("collab.teachingArea")}
                  <input value={inviteArea} onChange={(e) => setInviteArea(e.target.value)} required />
                </label>
                <label className="admin-field admin-field-wide">
                  {at("collab.proposedSchedule")}
                  <input value={inviteSchedule} onChange={(e) => setInviteSchedule(e.target.value)} required />
                </label>
                <label className="admin-field admin-field-wide">
                  {at("collab.message")}
                  <textarea rows={2} value={inviteMessage} onChange={(e) => setInviteMessage(e.target.value)} />
                </label>
                {inviteError && <p className="admin-field-error admin-field-wide">{inviteError}</p>}
                <div className="admin-form-actions">
                  <button type="button" className="button button-outline" onClick={() => setInviteMentorId("")}>{at("common.cancel")}</button>
                  <button type="submit" className="button button-gold">{at("collab.sendInvite")}</button>
                </div>
              </form>
            </div>
          )}
        </section>
      )}

      {mode === "invite-mentor" && (
        <section className="panel admin-module-panel">
          <h3>{at("collab.createInvitation")}</h3>
          <form className="admin-scholarship-form admin-form-spaced" onSubmit={submitInvitation} noValidate>
            <label className="admin-field">
              {at("accounts.mentorRole")}
              <select value={inviteMentorId} onChange={(e) => setInviteMentorId(e.target.value)} required>
                <option value="">{at("collab.selectMentor")}</option>
                {mentors.map((mentor) => (
                  <option key={mentor.id} value={mentor.id}>
                    {mentor.name} — {portalState.mentorMeta[mentor.id]?.expertise || mentor.institution}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              {at("collab.teachingArea")}
              <input value={inviteArea} onChange={(e) => setInviteArea(e.target.value)} placeholder="e.g. Research Writing" required />
            </label>
            <label className="admin-field admin-field-wide">
              {at("collab.purpose")}
              <input value={invitePurpose} onChange={(e) => setInvitePurpose(e.target.value)} placeholder="e.g. Semester mentorship cohort" required />
            </label>
            <label className="admin-field admin-field-wide">
              {at("collab.proposedSchedule")}
              <input value={inviteSchedule} onChange={(e) => setInviteSchedule(e.target.value)} placeholder="e.g. Thursdays 16:00–17:30 EAT" required />
            </label>
            <label className="admin-field admin-field-wide">
              {at("collab.message")}
              <textarea rows={3} value={inviteMessage} onChange={(e) => setInviteMessage(e.target.value)} />
            </label>
            {inviteError && <p className="admin-field-error admin-field-wide" role="alert">{inviteError}</p>}
            <div className="admin-form-actions">
              <button type="submit" className="button button-gold">
                <Send size={14} />
                {at("collab.sendInvite")}
              </button>
            </div>
          </form>

          <div className="admin-subsection">
            <h3>{at("collab.pendingInvitations")}</h3>
            <div className="admin-table-scroll">
              <table className="admin-management-table">
                <thead>
                  <tr>
                    <th>{at("accounts.mentorRole")}</th>
                    <th>{at("collab.teachingArea")}</th>
                    <th>{at("collab.proposedSchedule")}</th>
                    <th>{at("common.status")}</th>
                    <th>{at("common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {portalState.collaborations
                    .filter((c) => c.universityId === universityId && c.initiatedBy === "university")
                    .map((collab) => (
                      <tr key={collab.id}>
                        <td><strong>{collab.mentorName}</strong></td>
                        <td>{collab.teachingArea}</td>
                        <td>{collab.proposedSchedule}</td>
                        <td><span className={`admin-status-badge status-${collab.status}`}>{at(`collab.status.${collab.status}`)}</span></td>
                        <td>
                          {collab.status === "pending" && (
                            <button
                              className="admin-text-action danger"
                              onClick={() => setStatusModal({ collab, nextStatus: "withdrawn" })}
                            >
                              {at("collab.withdraw")}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {(mode === "main-overview" || mode === "mentor-requests" || mode === "my-collaborations") && (
        <section className="panel admin-module-panel">
          <div className="admin-module-toolbar">
            <label className="admin-module-search">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={at("common.search")} />
            </label>
            {mode === "main-overview" && (
              <label className="admin-module-filter">
                <span>{at("universities.name")}</span>
                <select value={universityFilter} onChange={(e) => setUniversityFilter(e.target.value)}>
                  <option value="all">{at("common.all")}</option>
                  {portalState.universities.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="admin-module-filter">
              <span>{at("common.status")}</span>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">{at("common.all")}</option>
                {allStatuses.map((s) => (
                  <option key={s} value={s}>{at(`collab.status.${s}`)}</option>
                ))}
              </select>
            </label>
            <strong className="admin-result-count">{scopedCollaborations.length}</strong>
          </div>

          {scopedCollaborations.length ? (
            <div className="admin-table-scroll">
              <table className="admin-management-table">
                <thead>
                  <tr>
                    <th>{at("accounts.mentorRole")}</th>
                    {mode === "main-overview" && <th>{at("universities.name")}</th>}
                    <th>{at("collab.teachingArea")}</th>
                    <th>{at("collab.initiatedBy")}</th>
                    <th>{at("common.status")}</th>
                    <th>{at("common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {scopedCollaborations.map((collab) => (
                    <tr key={collab.id}>
                      <td>
                        <strong>{collab.mentorName}</strong>
                        <small className="admin-table-sub">{collab.purpose}</small>
                      </td>
                      {mode === "main-overview" && (
                        <td>{getUniversityName(portalState.universities, collab.universityId)}</td>
                      )}
                      <td>
                        {collab.teachingArea}
                        <small className="admin-table-sub">{collab.proposedSchedule}</small>
                      </td>
                      <td>
                        {collab.initiatedBy === "university" ? at("roles.universityAdmin") : at("accounts.mentorRole")}
                      </td>
                      <td>
                        <span className={`admin-status-badge status-${collab.status}`}>
                          {at(`collab.status.${collab.status}`)}
                        </span>
                      </td>
                      <td>
                        <div className="admin-account-actions">
                          <button className="admin-text-action" onClick={() => openWorkspace(collab)}>
                            <Handshake size={13} />
                            {at("collab.workspace")}
                          </button>
                          {mode !== "main-overview" && collab.status === "pending" && collab.initiatedBy === "mentor" && (
                            <>
                              <button className="admin-text-action" onClick={() => setStatusModal({ collab, nextStatus: "accepted" })}>
                                <Check size={13} /> {at("collab.accept")}
                              </button>
                              <button className="admin-text-action" onClick={() => setStatusModal({ collab, nextStatus: "moreInformation" })}>
                                {at("collab.moreInfo")}
                              </button>
                              <button className="admin-text-action danger" onClick={() => setStatusModal({ collab, nextStatus: "declined" })}>
                                {at("collab.decline")}
                              </button>
                            </>
                          )}
                          {mode !== "main-overview" && collab.status === "accepted" && onOpenMessages && (
                            <button className="admin-text-action" onClick={() => onOpenMessages(collab.id)}>
                              <MessageCircle size={13} /> {at("uniNav.messages")}
                            </button>
                          )}
                          {mode !== "main-overview" && collab.status === "accepted" && (
                            <button className="admin-text-action danger" onClick={() => setStatusModal({ collab, nextStatus: "ended" })}>
                              {at("collab.end")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty-state">
              <Handshake size={24} />
              <p>{at("common.noResults")}</p>
            </div>
          )}
        </section>
      )}

      {mode === "meetings" && (
        <section className="panel admin-module-panel">
          {scopedMeetings.length ? (
            <div className="admin-table-scroll">
              <table className="admin-management-table">
                <thead>
                  <tr>
                    <th>{at("collab.meetingTitle")}</th>
                    <th>{at("accounts.mentorRole")}</th>
                    <th>{at("collab.schedule")}</th>
                    <th>{at("collab.locationOrLink")}</th>
                    <th>{at("common.status")}</th>
                    <th>{at("common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {scopedMeetings.map((mtg) => (
                    <tr key={mtg.id}>
                      <td>
                        <strong>{mtg.title}</strong>
                        <small className="admin-table-sub">{mtg.agenda}</small>
                      </td>
                      <td>{mtg.mentorName}</td>
                      <td>
                        <CalendarDays size={12} /> {mtg.date} · <Clock3 size={12} /> {mtg.time} ({mtg.durationMinutes}m)
                      </td>
                      <td>{mtg.locationOrLink}</td>
                      <td><span className={`admin-status-badge status-${mtg.status}`}>{mtg.status}</span></td>
                      <td>
                        {mtg.status === "scheduled" && (
                          <div className="admin-account-actions">
                            <button className="admin-text-action" onClick={() => updateMeetingStatus(mtg, "completed")}>
                              {at("collab.markCompleted")}
                            </button>
                            <button className="admin-text-action danger" onClick={() => updateMeetingStatus(mtg, "cancelled")}>
                              {at("common.cancel")}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty-state">
              <CalendarDays size={24} />
              <p>{at("collab.noMeetings")}</p>
            </div>
          )}
        </section>
      )}

      {mode === "mentor-performance" && (
        <section className="panel admin-module-panel">
          {activeCollabsForUni.length ? (
            <div className="admin-scholarship-grid">
              {activeCollabsForUni.map((collab) => {
                const meetingsDone = scopedMeetings.filter((m) => m.collaborationId === collab.id && m.status === "completed").length;
                return (
                  <article className="panel admin-mentor-card" key={collab.id}>
                    <div className="admin-scholarship-card-heading">
                      <strong>{collab.mentorName}</strong>
                      <span className="admin-rating-pill">
                        <Star size={13} />
                        {collab.evaluationRating ? `${collab.evaluationRating}/5` : at("collab.notRated")}
                      </span>
                    </div>
                    <p className="admin-table-sub">{collab.teachingArea}</p>
                    <dl className="admin-compact-kv">
                      <div><dt>{at("collab.tabs.tutorials")}</dt><dd>{formatNumber(collab.tutorialPlans.length)}</dd></div>
                      <div><dt>{at("collab.tabs.materials")}</dt><dd>{formatNumber(collab.learningMaterials.length)}</dd></div>
                      <div><dt>{at("collab.tabs.sessions")}</dt><dd>{formatNumber(collab.sessionsSummary.length + meetingsDone)}</dd></div>
                      <div><dt>{at("common.status")}</dt><dd>{at(`collab.status.${collab.status}`)}</dd></div>
                    </dl>
                    {collab.evaluationNote && <p className="admin-card-body-copy">{collab.evaluationNote}</p>}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="admin-empty-state">
              <Users size={24} />
              <p>{at("collab.noActiveCollaborations")}</p>
            </div>
          )}
        </section>
      )}

      {mode === "collaboration-reports" && (
        <section className="panel admin-module-panel">
          <div className="protection-stat-grid">
            {allStatuses.slice(0, 6).map((st) => {
              const count = portalState.collaborations.filter(
                (c) => c.universityId === universityId && c.status === st,
              ).length;
              return (
                <article className="protection-stat" key={st}>
                  <span>{at(`collab.status.${st}`)}</span>
                  <strong>{formatNumber(count)}</strong>
                </article>
              );
            })}
          </div>
          <div className="admin-subsection">
            <h3>{at("collab.historySummary")}</h3>
            <p className="admin-muted-inline">{at("analytics.realCountsNotice")}</p>
            <div className="admin-table-scroll">
              <table className="admin-management-table">
                <thead>
                  <tr>
                    <th>{at("accounts.mentorRole")}</th>
                    <th>{at("collab.teachingArea")}</th>
                    <th>{at("collab.tabs.sessions")}</th>
                    <th>{at("common.status")}</th>
                    <th>{at("collab.lastUpdated")}</th>
                  </tr>
                </thead>
                <tbody>
                  {portalState.collaborations
                    .filter((c) => c.universityId === universityId)
                    .map((collab) => (
                      <tr key={collab.id}>
                        <td><strong>{collab.mentorName}</strong></td>
                        <td>{collab.teachingArea}</td>
                        <td>{collab.sessionsSummary.length}</td>
                        <td><span className={`admin-status-badge status-${collab.status}`}>{at(`collab.status.${collab.status}`)}</span></td>
                        <td>{formatDate(collab.updatedAt, { month: "short", day: "numeric", year: "numeric" })}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {selectedCollab && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedCollabId(""); }}>
          <section className="admin-modal admin-scholarship-editor" role="dialog" aria-modal="true" aria-labelledby="collab-ws-title">
            <header className="admin-modal-header">
              <div>
                <span className="admin-module-eyebrow">
                  {getUniversityName(portalState.universities, selectedCollab.universityId)}
                </span>
                <h2 id="collab-ws-title">{selectedCollab.mentorName}</h2>
              </div>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setSelectedCollabId("")}>
                <X size={18} />
              </button>
            </header>

            <div className="admin-workspace-meta">
              <span className={`admin-status-badge status-${selectedCollab.status}`}>
                {at(`collab.status.${selectedCollab.status}`)}
              </span>
              <span>{selectedCollab.teachingArea}</span>
              <span>{selectedCollab.proposedSchedule}</span>
            </div>

            <div className="admin-tab-strip" role="tablist">
              {(["tutorials", "materials", "sessions", "progress", "evaluation", "history"] as WorkspaceTab[]).map((tab) => (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={workspaceTab === tab}
                  className={workspaceTab === tab ? "active" : ""}
                  onClick={() => setWorkspaceTab(tab)}
                >
                  {at(`collab.tabs.${tab}`)}
                </button>
              ))}
            </div>

            <div className="admin-workspace-body">
              {(workspaceTab === "tutorials" || workspaceTab === "materials" || workspaceTab === "sessions") && (() => {
                const fieldMap = {
                  tutorials: "tutorialPlans",
                  materials: "learningMaterials",
                  sessions: "sessionsSummary",
                } as const;
                const field = fieldMap[workspaceTab];
                const items = selectedCollab[field];
                return (
                  <div>
                    {items.length ? (
                      <ul className="admin-compact-list">
                        {items.map((item, idx) => (
                          <li key={`${field}-${idx}`}><FileText size={13} /> {item}</li>
                        ))}
                      </ul>
                    ) : <p className="admin-muted-inline">{at("collab.noItemsYet")}</p>}
                    {mode !== "main-overview" && (
                      <div className="admin-inline-add">
                        <input
                          value={newWorkspaceItem}
                          onChange={(e) => setNewWorkspaceItem(e.target.value)}
                          placeholder={at("collab.addEntryPlaceholder")}
                        />
                        <button className="button button-gold" onClick={() => addWorkspaceListItem(field)}>
                          <Plus size={14} /> {at("collab.addEntry")}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              {workspaceTab === "progress" && (
                <div className="admin-field">
                  <span>{at("collab.tabs.progress")}</span>
                  <textarea
                    rows={4}
                    readOnly={mode === "main-overview"}
                    value={progressNoteDraft}
                    onChange={(e) => setProgressNoteDraft(e.target.value)}
                  />
                  {mode !== "main-overview" && (
                    <div className="admin-form-actions">
                      <button className="button button-gold" onClick={() => saveWorkspaceNote("studentProgressNote", progressNoteDraft)}>
                        {at("common.save")}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {workspaceTab === "evaluation" && (
                <div className="admin-scholarship-form">
                  <label className="admin-field">
                    <span>{at("collab.rating")}</span>
                    <select
                      disabled={mode === "main-overview"}
                      value={evalRatingDraft}
                      onChange={(e) => setEvalRatingDraft(Number(e.target.value))}
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} / 5</option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field admin-field-wide">
                    <span>{at("collab.tabs.evaluation")}</span>
                    <textarea
                      rows={4}
                      readOnly={mode === "main-overview"}
                      value={evalNoteDraft}
                      onChange={(e) => setEvalNoteDraft(e.target.value)}
                    />
                  </label>
                  {mode !== "main-overview" && (
                    <div className="admin-form-actions">
                      <button className="button button-gold" onClick={() => saveWorkspaceNote("evaluationNote", evalNoteDraft, evalRatingDraft)}>
                        {at("common.save")}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {workspaceTab === "history" && (
                <ul className="protection-audit-list">
                  {selectedCollab.history.map((event) => (
                    <li key={event.id}>
                      <span className="protection-audit-icon"><Handshake size={14} /></span>
                      <div>
                        <strong>{event.action}</strong>
                        <small>{event.actor}{event.note ? ` · ${event.note}` : ""}</small>
                      </div>
                      <time>{formatDate(event.at, { month: "short", day: "numeric", year: "numeric" })}</time>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      {statusModal && (
        <div className="admin-modal-backdrop">
          <section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="collab-status-title">
            <header className="admin-modal-header">
              <h2 id="collab-status-title">{at("protection.confirmTitle")}</h2>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setStatusModal(null)}>
                <X size={18} />
              </button>
            </header>
            <p>
              <strong>{statusModal.collab.mentorName}</strong> →{" "}
              <span className={`admin-status-badge status-${statusModal.nextStatus}`}>
                {at(`collab.status.${statusModal.nextStatus}`)}
              </span>
            </p>
            <label className="admin-field admin-field-wide admin-form-spaced">
              {at("collab.statusNote")}
              <textarea rows={2} value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
            </label>
            <footer className="admin-form-actions">
              <button className="button button-outline" onClick={() => setStatusModal(null)}>{at("common.cancel")}</button>
              <button className="button button-gold" onClick={applyStatusChange}>{at("common.confirm")}</button>
            </footer>
          </section>
        </div>
      )}

      {meetingModalOpen && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setMeetingModalOpen(false); }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="mtg-create-title">
            <header className="admin-modal-header">
              <h2 id="mtg-create-title">{at("collab.scheduleMeeting")}</h2>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setMeetingModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form className="admin-scholarship-form" onSubmit={createMeeting}>
              <label className="admin-field admin-field-wide">
                {at("collab.collaboration")}
                <select value={meetingCollabId} onChange={(e) => setMeetingCollabId(e.target.value)} required>
                  {activeCollabsForUni.map((c) => (
                    <option key={c.id} value={c.id}>{c.mentorName} — {c.teachingArea}</option>
                  ))}
                </select>
              </label>
              <label className="admin-field admin-field-wide">
                {at("collab.meetingTitle")}
                <input value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} required />
              </label>
              <label className="admin-field">
                {at("collab.date")}
                <input type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} required />
              </label>
              <label className="admin-field">
                {at("collab.time")}
                <input type="time" value={meetingTime} onChange={(e) => setMeetingTime(e.target.value)} required />
              </label>
              <label className="admin-field">
                {at("collab.durationMinutes")}
                <input type="number" min={15} max={240} value={meetingDuration} onChange={(e) => setMeetingDuration(Number(e.target.value) || 60)} />
              </label>
              <label className="admin-field">
                {at("collab.locationOrLink")}
                <input value={meetingLocation} onChange={(e) => setMeetingLocation(e.target.value)} placeholder="Online / Room" />
              </label>
              <label className="admin-field admin-field-wide">
                {at("collab.agenda")}
                <textarea rows={2} value={meetingAgenda} onChange={(e) => setMeetingAgenda(e.target.value)} />
              </label>
              <div className="admin-form-actions">
                <button type="button" className="button button-outline" onClick={() => setMeetingModalOpen(false)}>{at("common.cancel")}</button>
                <button type="submit" className="button button-gold">{at("collab.scheduleMeeting")}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
