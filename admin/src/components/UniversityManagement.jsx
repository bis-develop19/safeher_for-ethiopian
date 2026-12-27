import { useMemo, useState } from "react";
import { Building2, CheckCircle2, Eye, History, MailPlus, Pencil, Plus, RefreshCw, Search, ShieldAlert, ShieldCheck, UserCheck, UserMinus, X, } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@safeher/i18n";
import { createDemoAccount, updateDemoAccountStatus } from "@safeher/utils";
import { adminActorLabel, getActiveUniversityAdmin, getUniversityName, makeAdminId, } from "../admin-store";
const blankUniDraft = () => ({
    name: "",
    code: "",
    location: "",
    region: "",
    description: "",
    contactEmail: "",
    contactPhone: "",
    website: "",
});
export function UniversityManagement({ mode, portalState, accounts, session, globalSearch, onUpdatePortal, showToast, }) {
    const { t: at } = useTranslation("admin");
    const actor = adminActorLabel(session);
    const [search, setSearch] = useState(globalSearch);
    const [statusFilter, setStatusFilter] = useState("all");
    const [editingUni, setEditingUni] = useState(null);
    const [uniEditorOpen, setUniEditorOpen] = useState(false);
    const [uniDraft, setUniDraft] = useState(blankUniDraft);
    const [uniFormError, setUniFormError] = useState("");
    const [viewingUni, setViewingUni] = useState(null);
    const [toggleUniTarget, setToggleUniTarget] = useState(null);
    const [inviteTargetUniId, setInviteTargetUniId] = useState("");
    const [inviteOpen, setInviteOpen] = useState(false);
    const [inviteName, setInviteName] = useState("");
    const [inviteEmail, setInviteEmail] = useState("");
    const [invitePassword, setInvitePassword] = useState("");
    const [invitePhone, setInvitePhone] = useState("");
    const [inviteTitle, setInviteTitle] = useState("");
    const [inviteNote, setInviteNote] = useState("");
    const [inviteReplaceReason, setInviteReplaceReason] = useState("");
    const [inviteError, setInviteError] = useState("");
    const [inviteBusy, setInviteBusy] = useState(false);
    const [deactivateAdminTarget, setDeactivateAdminTarget] = useState(null);
    const [deactivateReason, setDeactivateReason] = useState("");
    const [deactivateError, setDeactivateError] = useState("");
    const query = (search || globalSearch).trim().toLowerCase();
    const filteredUniversities = useMemo(() => {
        return portalState.universities.filter((uni) => {
            const admin = getActiveUniversityAdmin(portalState.universityAdmins, uni.id);
            const haystack = `${uni.name} ${uni.code} ${uni.location} ${uni.region} ${admin?.name || ""} ${admin?.email || ""}`.toLowerCase();
            return haystack.includes(query) && (statusFilter === "all" || uni.status === statusFilter);
        });
    }, [portalState.universities, portalState.universityAdmins, query, statusFilter]);
    const filteredAdmins = useMemo(() => {
        return portalState.universityAdmins
            .filter((assignment) => {
            const uniName = getUniversityName(portalState.universities, assignment.universityId);
            const haystack = `${assignment.name} ${assignment.email} ${assignment.title} ${uniName}`.toLowerCase();
            return haystack.includes(query) && (statusFilter === "all" || assignment.status === statusFilter);
        })
            .sort((a, b) => b.invitedAt.localeCompare(a.invitedAt));
    }, [portalState.universityAdmins, portalState.universities, query, statusFilter]);
    const openNewUni = () => {
        setEditingUni(null);
        setUniDraft(blankUniDraft());
        setUniFormError("");
        setUniEditorOpen(true);
    };
    const openEditUni = (uni) => {
        setEditingUni(uni);
        setUniDraft({
            name: uni.name,
            code: uni.code,
            location: uni.location,
            region: uni.region,
            description: uni.description,
            contactEmail: uni.contactEmail,
            contactPhone: uni.contactPhone,
            website: uni.website,
        });
        setUniFormError("");
        setUniEditorOpen(true);
    };
    const saveUniversity = (event) => {
        event.preventDefault();
        setUniFormError("");
        if (!uniDraft.name.trim() || !uniDraft.code.trim() || !uniDraft.location.trim()) {
            setUniFormError(at("universities.requiredFields"));
            return;
        }
        if (uniDraft.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(uniDraft.contactEmail.trim())) {
            setUniFormError(at("auth.invalidEmail"));
            return;
        }
        const now = new Date().toISOString();
        onUpdatePortal((state) => {
            if (editingUni) {
                const updated = {
                    ...editingUni,
                    ...uniDraft,
                    name: uniDraft.name.trim(),
                    code: uniDraft.code.trim().toUpperCase(),
                    updatedAt: now,
                };
                return {
                    ...state,
                    universities: state.universities.map((u) => (u.id === editingUni.id ? updated : u)),
                    auditLogs: [
                        {
                            id: makeAdminId("audit"),
                            category: "university",
                            action: "University updated",
                            actor,
                            actorTier: session.tier,
                            targetType: "university",
                            targetId: updated.id,
                            targetName: updated.name,
                            universityId: updated.id,
                            previousStatus: editingUni.status,
                            newStatus: updated.status,
                            at: now,
                        },
                        ...state.auditLogs,
                    ],
                };
            }
            const created = {
                id: makeAdminId("uni"),
                name: uniDraft.name.trim(),
                code: uniDraft.code.trim().toUpperCase(),
                location: uniDraft.location.trim(),
                region: uniDraft.region.trim() || uniDraft.location.trim(),
                description: uniDraft.description.trim(),
                contactEmail: uniDraft.contactEmail.trim(),
                contactPhone: uniDraft.contactPhone.trim(),
                website: uniDraft.website.trim(),
                status: "active",
                publishedActivitiesCount: 0,
                createdAt: now,
                updatedAt: now,
            };
            return {
                ...state,
                universities: [created, ...state.universities],
                notifications: [
                    {
                        id: makeAdminId("notif"),
                        scope: "main",
                        kind: "university",
                        title: created.name,
                        body: at("universities.createdAssignNotice"),
                        createdAt: now,
                        read: false,
                    },
                    ...state.notifications,
                ],
                auditLogs: [
                    {
                        id: makeAdminId("audit"),
                        category: "university",
                        action: "University added",
                        actor,
                        actorTier: session.tier,
                        targetType: "university",
                        targetId: created.id,
                        targetName: created.name,
                        universityId: created.id,
                        newStatus: "active",
                        at: now,
                    },
                    ...state.auditLogs,
                ],
            };
        });
        setUniEditorOpen(false);
        setEditingUni(null);
        showToast(editingUni ? at("universities.updatedToast") : at("universities.createdToast"));
    };
    const confirmToggleUniversity = () => {
        if (!toggleUniTarget)
            return;
        const nextStatus = toggleUniTarget.status === "active" ? "inactive" : "active";
        const now = new Date().toISOString();
        onUpdatePortal((state) => ({
            ...state,
            universities: state.universities.map((u) => u.id === toggleUniTarget.id ? { ...u, status: nextStatus, updatedAt: now } : u),
            auditLogs: [
                {
                    id: makeAdminId("audit"),
                    category: "university",
                    action: nextStatus === "active" ? "University activated" : "University deactivated",
                    actor,
                    actorTier: session.tier,
                    targetType: "university",
                    targetId: toggleUniTarget.id,
                    targetName: toggleUniTarget.name,
                    universityId: toggleUniTarget.id,
                    previousStatus: toggleUniTarget.status,
                    newStatus: nextStatus,
                    at: now,
                },
                ...state.auditLogs,
            ],
        }));
        setToggleUniTarget(null);
        showToast(at("universities.statusUpdatedToast"));
    };
    const openInviteModal = (universityId) => {
        const targetId = universityId || portalState.universities[0]?.id || "";
        setInviteTargetUniId(targetId);
        setInviteName("");
        setInviteEmail("");
        setInvitePassword("");
        setInvitePhone("");
        setInviteTitle("University Coordinator");
        setInviteNote("");
        setInviteReplaceReason("");
        setInviteError("");
        setInviteBusy(false);
        setInviteOpen(true);
    };
    const currentActiveForInvite = inviteTargetUniId
        ? getActiveUniversityAdmin(portalState.universityAdmins, inviteTargetUniId)
        : undefined;
    const submitInvitation = async (event) => {
        event.preventDefault();
        setInviteError("");
        if (!inviteTargetUniId) {
            setInviteError(at("auth.selectUniversityRequired"));
            return;
        }
        if (!inviteName.trim()
            || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())
            || invitePassword.length < 8
            || !/^[+]?[0-9\s()-]{7,20}$/.test(invitePhone.trim())) {
            setInviteError(at("universities.inviteValidationError"));
            return;
        }
        if (currentActiveForInvite && !inviteReplaceReason.trim()) {
            setInviteError(at("universities.replaceReasonRequired"));
            return;
        }
        setInviteBusy(true);
        const now = new Date().toISOString();
        const uniName = getUniversityName(portalState.universities, inviteTargetUniId);
        const accountId = makeAdminId("uadmin");
        try {
            await createDemoAccount({
                id: accountId,
                name: inviteName.trim(),
                email: inviteEmail.trim(),
                password: invitePassword,
                phone: invitePhone.trim(),
                role: "university_admin",
                status: "active",
                institution: uniName,
                universityId: inviteTargetUniId,
            }, currentActiveForInvite?.id);
            const created = {
                id: accountId,
                universityId: inviteTargetUniId,
                name: inviteName.trim(),
                email: inviteEmail.trim(),
                title: inviteTitle.trim() || "University Admin",
                status: "active",
                invitedBy: actor,
                invitedAt: now,
                activatedAt: now,
                invitationNote: inviteNote.trim() || undefined,
            };
            onUpdatePortal((state) => {
                const updatedAdmins = state.universityAdmins.map((assignment) => {
                    if (assignment.universityId !== inviteTargetUniId
                        || assignment.status === "replaced")
                        return assignment;
                    return {
                        ...assignment,
                        status: "replaced",
                        endedAt: now,
                        endReason: "Replaced by a newly created University Admin account.",
                    };
                });
                return {
                    ...state,
                    universityAdmins: [created, ...updatedAdmins],
                notifications: [
                    {
                        id: makeAdminId("notif"),
                        scope: "main",
                        kind: "invitation",
                        title: at("universities.invitationCreatedTitle"),
                        body: `${created.name} (${uniName}) — ${at("universities.awaitingSetup")}`,
                        createdAt: now,
                        read: false,
                    },
                    ...state.notifications,
                ],
                auditLogs: [
                    {
                        id: makeAdminId("audit"),
                        category: "university-admin",
                        action: currentActiveForInvite
                            ? "Replacement University Admin created"
                            : "University Admin created",
                        actor,
                        actorTier: session.tier,
                        targetType: "university-admin",
                        targetId: created.id,
                        targetName: `${created.name} (${uniName})`,
                        universityId: inviteTargetUniId,
                        newStatus: "active",
                        details: currentActiveForInvite
                            ? `Will replace ${currentActiveForInvite.name} upon activation. Reason: ${inviteReplaceReason.trim()}`
                            : inviteNote.trim() || undefined,
                        at: now,
                    },
                    ...state.auditLogs,
                ],
                };
            });
            setInviteOpen(false);
            showToast(at("universities.invitationCreatedToast"));
        }
        catch (error) {
            setInviteError(error instanceof Error && error.message === "DUPLICATE_EMAIL"
                ? at("mentorRegistration.emailDuplicate")
                : at("universities.inviteValidationError"));
        }
        finally {
            setInviteBusy(false);
        }
    };
    const activateInvitedAdmin = (assignment) => {
        const now = new Date().toISOString();
        const uniName = getUniversityName(portalState.universities, assignment.universityId);
        try {
            updateDemoAccountStatus(assignment.id, "active");
        }
        catch (error) {
            showToast(at("universities.inviteValidationError"));
            return;
        }
        onUpdatePortal((state) => {
            const previousActive = state.universityAdmins.find((a) => a.universityId === assignment.universityId && a.status === "active" && a.id !== assignment.id);
            const nextAdmins = state.universityAdmins.map((item) => {
                if (item.id === assignment.id) {
                    return { ...item, status: "active", activatedAt: now };
                }
                if (item.universityId === assignment.universityId && item.status === "active") {
                    return {
                        ...item,
                        status: "replaced",
                        endedAt: now,
                        endReason: `Replaced by ${assignment.name} (single active University Admin rule).`,
                    };
                }
                return item;
            });
            const newLogs = [
                {
                    id: makeAdminId("audit"),
                    category: "university-admin",
                    action: "University Admin activated",
                    actor,
                    actorTier: session.tier,
                    targetType: "university-admin",
                    targetId: assignment.id,
                    targetName: `${assignment.name} (${uniName})`,
                    universityId: assignment.universityId,
                    previousStatus: assignment.status,
                    newStatus: "active",
                    details: previousActive
                        ? `Single-admin rule enforced: ${previousActive.name} moved to replaced history.`
                        : "Activated after demo invitation setup confirmation.",
                    at: now,
                },
            ];
            if (previousActive) {
                newLogs.push({
                    id: makeAdminId("audit"),
                    category: "university-admin",
                    action: "Previous University Admin replaced",
                    actor,
                    actorTier: session.tier,
                    targetType: "university-admin",
                    targetId: previousActive.id,
                    targetName: `${previousActive.name} (${uniName})`,
                    universityId: assignment.universityId,
                    previousStatus: "active",
                    newStatus: "replaced",
                    details: `Replaced by ${assignment.name}. Record retained in history.`,
                    at: now,
                });
            }
            return {
                ...state,
                universityAdmins: nextAdmins,
                auditLogs: [...newLogs, ...state.auditLogs],
            };
        });
        showToast(at("universities.adminActivatedToast"));
    };
    const confirmDeactivateAdmin = () => {
        if (!deactivateAdminTarget)
            return;
        if (!deactivateReason.trim()) {
            setDeactivateError(at("common.required"));
            return;
        }
        const now = new Date().toISOString();
        const uniName = getUniversityName(portalState.universities, deactivateAdminTarget.universityId);
        try {
            updateDemoAccountStatus(deactivateAdminTarget.id, "inactive");
        }
        catch (error) {
            setDeactivateError(at("universities.inviteValidationError"));
            return;
        }
        onUpdatePortal((state) => ({
            ...state,
            universityAdmins: state.universityAdmins.map((item) => item.id === deactivateAdminTarget.id
                ? { ...item, status: "inactive", endedAt: now, endReason: deactivateReason.trim() }
                : item),
            auditLogs: [
                {
                    id: makeAdminId("audit"),
                    category: "university-admin",
                    action: "University Admin deactivated",
                    actor,
                    actorTier: session.tier,
                    targetType: "university-admin",
                    targetId: deactivateAdminTarget.id,
                    targetName: `${deactivateAdminTarget.name} (${uniName})`,
                    universityId: deactivateAdminTarget.universityId,
                    previousStatus: deactivateAdminTarget.status,
                    newStatus: "inactive",
                    details: deactivateReason.trim(),
                    at: now,
                },
                ...state.auditLogs,
            ],
        }));
        setDeactivateAdminTarget(null);
        setDeactivateReason("");
        setDeactivateError("");
        showToast(at("universities.adminDeactivatedToast"));
    };
    const uniStats = (uni) => {
        const affiliatedUsers = accounts.filter((a) => a.role === "user" && a.institution.toLowerCase() === uni.name.toLowerCase()).length;
        const activeCollabs = portalState.collaborations.filter((c) => c.universityId === uni.id && c.status === "accepted").length;
        const pendingCollabs = portalState.collaborations.filter((c) => c.universityId === uni.id && c.status === "pending").length;
        const meetingsCount = portalState.meetings.filter((m) => m.universityId === uni.id && m.status === "scheduled").length;
        return { affiliatedUsers, activeCollabs, pendingCollabs, meetingsCount };
    };
    return (<div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">{at("roles.mainAdmin")}</span>
          <h2>
            {mode === "universities" ? at("universities.title") : at("universities.adminsTitle")}
          </h2>
          <p>
            {mode === "universities"
            ? at("universities.subtitle")
            : at("universities.adminsSubtitle")}
          </p>
        </div>
        <div className="admin-header-button-group">
          {mode === "universities" ? (<button className="button button-gold" onClick={openNewUni}>
              <Plus size={16}/>
              {at("universities.add")}
            </button>) : (<button className="button button-gold" onClick={() => openInviteModal()}>
              <MailPlus size={16}/>
              {at("universities.inviteAdmin")}
            </button>)}
        </div>
      </header>

      <p className="admin-demo-notice">
        <ShieldAlert size={15}/>
        {at("universities.singleAdminRuleNotice")} {at("common.demo")}
      </p>

      <section className="panel admin-module-panel">
        <div className="admin-module-toolbar">
          <label className="admin-module-search">
            <Search size={16}/>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={mode === "universities"
            ? at("universities.searchPlaceholder")
            : at("universities.searchAdminsPlaceholder")}/>
          </label>
          <label className="admin-module-filter">
            <span>{at("common.status")}</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">{at("common.all")}</option>
              {mode === "universities" ? (<>
                  <option value="active">{at("accounts.active")}</option>
                  <option value="inactive">{at("accounts.inactive")}</option>
                </>) : (<>
                  <option value="active">{at("accounts.active")}</option>
                  <option value="invited">{at("universities.invited")}</option>
                  <option value="inactive">{at("accounts.inactive")}</option>
                  <option value="replaced">{at("universities.replaced")}</option>
                </>)}
            </select>
          </label>
          <strong className="admin-result-count">
            {mode === "universities" ? filteredUniversities.length : filteredAdmins.length}
          </strong>
        </div>

        {mode === "universities" ? (filteredUniversities.length ? (<div className="admin-table-scroll">
              <table className="admin-management-table">
                <thead>
                  <tr>
                    <th>{at("universities.name")}</th>
                    <th>{at("universities.location")}</th>
                    <th>{at("universities.assignedAdmin")}</th>
                    <th>{at("universities.activityStats")}</th>
                    <th>{at("common.status")}</th>
                    <th>{at("common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUniversities.map((uni) => {
                const activeAdmin = getActiveUniversityAdmin(portalState.universityAdmins, uni.id);
                const pendingInvite = portalState.universityAdmins.find((a) => a.universityId === uni.id && a.status === "invited");
                const stats = uniStats(uni);
                return (<tr key={uni.id}>
                        <td>
                          <span className="admin-person">
                            <span className="admin-person-avatar">{uni.code.slice(0, 3)}</span>
                            <span>
                              <strong>{uni.name}</strong>
                              <small className="admin-table-sub">{uni.contactEmail || uni.code}</small>
                            </span>
                          </span>
                        </td>
                        <td>
                          {uni.location}
                          <small className="admin-table-sub">{uni.region}</small>
                        </td>
                        <td>
                          {activeAdmin ? (<span>
                              <strong>{activeAdmin.name}</strong>
                              <small className="admin-table-sub">{activeAdmin.email}</small>
                            </span>) : pendingInvite ? (<span className="admin-status-badge status-draft">
                              {at("universities.invited")}: {pendingInvite.name}
                            </span>) : (<span className="admin-muted-inline">{at("universities.unassigned")}</span>)}
                        </td>
                        <td>
                          <div className="admin-mini-stat-line">
                            <span>{stats.affiliatedUsers} {at("accounts.userRole")}</span>
                            <span>·</span>
                            <span>{stats.activeCollabs} {at("collab.activeShort")}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`admin-status-badge status-${uni.status}`}>
                            {at(`accounts.${uni.status}`)}
                          </span>
                        </td>
                        <td>
                          <div className="admin-account-actions">
                            <button className="admin-icon-action" aria-label={`${at("common.view")} ${uni.name}`} onClick={() => setViewingUni(uni)}>
                              <Eye size={15}/>
                            </button>
                            <button className="admin-icon-action" aria-label={`${at("common.edit")} ${uni.name}`} onClick={() => openEditUni(uni)}>
                              <Pencil size={15}/>
                            </button>
                            <button className="admin-text-action" onClick={() => openInviteModal(uni.id)}>
                              {activeAdmin ? <RefreshCw size={13}/> : <UserCheck size={13}/>}
                              {activeAdmin ? at("universities.replace") : at("universities.assign")}
                            </button>
                            <button className={`admin-text-action ${uni.status === "active" ? "danger" : ""}`} onClick={() => setToggleUniTarget(uni)}>
                              {uni.status === "active" ? at("common.deactivate") : at("common.activate")}
                            </button>
                          </div>
                        </td>
                      </tr>);
            })}
                </tbody>
              </table>
            </div>) : (<div className="admin-empty-state">
              <Building2 size={24}/>
              <p>{at("common.noResults")}</p>
            </div>)) : filteredAdmins.length ? (<div className="admin-table-scroll">
            <table className="admin-management-table">
              <thead>
                <tr>
                  <th>{at("common.name")}</th>
                  <th>{at("universities.name")}</th>
                  <th>{at("universities.roleTitle")}</th>
                  <th>{at("universities.invitedAt")}</th>
                  <th>{at("common.status")}</th>
                  <th>{at("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAdmins.map((assignment) => {
                const uniName = getUniversityName(portalState.universities, assignment.universityId);
                return (<tr key={assignment.id}>
                      <td>
                        <span className="admin-person">
                          <span className="admin-person-avatar">
                            {assignment.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                          </span>
                          <span>
                            <strong>{assignment.name}</strong>
                            <small className="admin-table-sub">{assignment.email}</small>
                          </span>
                        </span>
                      </td>
                      <td>{uniName}</td>
                      <td>{assignment.title}</td>
                      <td>{formatDate(assignment.invitedAt, { month: "short", day: "numeric", year: "numeric" })}</td>
                      <td>
                        <span className={`admin-status-badge status-${assignment.status}`}>
                          {assignment.status === "invited"
                        ? at("universities.invited")
                        : assignment.status === "replaced"
                            ? at("universities.replaced")
                            : at(`accounts.${assignment.status}`)}
                        </span>
                      </td>
                      <td>
                        <div className="admin-account-actions">
                          {assignment.status === "invited" && (<button className="admin-text-action" onClick={() => activateInvitedAdmin(assignment)}>
                              <CheckCircle2 size={14}/>
                              {at("universities.completeSetup")}
                            </button>)}
                          {assignment.status === "active" && (<>
                              <button className="admin-text-action" onClick={() => openInviteModal(assignment.universityId)}>
                                <RefreshCw size={13}/>
                                {at("universities.replace")}
                              </button>
                              <button className="admin-text-action danger" onClick={() => {
                            setDeactivateAdminTarget(assignment);
                            setDeactivateReason("");
                            setDeactivateError("");
                        }}>
                                <UserMinus size={13}/>
                                {at("common.deactivate")}
                              </button>
                            </>)}
                          {(assignment.status === "replaced" || assignment.status === "inactive") && (<span className="admin-muted-inline">
                              <History size={12}/> {at("universities.historyRetained")}
                            </span>)}
                        </div>
                      </td>
                    </tr>);
            })}
              </tbody>
            </table>
          </div>) : (<div className="admin-empty-state">
            <ShieldCheck size={24}/>
            <p>{at("common.noResults")}</p>
          </div>)}
      </section>

      {uniEditorOpen && (<div className="admin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget)
            setUniEditorOpen(false); }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="uni-editor-title">
            <header className="admin-modal-header">
              <div>
                <span className="admin-module-eyebrow">{at("universities.title")}</span>
                <h2 id="uni-editor-title">{editingUni ? at("universities.edit") : at("universities.add")}</h2>
              </div>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setUniEditorOpen(false)}>
                <X size={18}/>
              </button>
            </header>
            <form className="admin-scholarship-form" onSubmit={saveUniversity} noValidate>
              <label className="admin-field">
                {at("universities.name")}
                <input value={uniDraft.name} onChange={(e) => setUniDraft((d) => ({ ...d, name: e.target.value }))} required/>
              </label>
              <label className="admin-field">
                {at("universities.code")}
                <input value={uniDraft.code} onChange={(e) => setUniDraft((d) => ({ ...d, code: e.target.value }))} placeholder="e.g. AAU" required/>
              </label>
              <label className="admin-field">
                {at("universities.location")}
                <input value={uniDraft.location} onChange={(e) => setUniDraft((d) => ({ ...d, location: e.target.value }))} required/>
              </label>
              <label className="admin-field">
                {at("universities.region")}
                <input value={uniDraft.region} onChange={(e) => setUniDraft((d) => ({ ...d, region: e.target.value }))}/>
              </label>
              <label className="admin-field">
                {at("universities.contactEmail")}
                <input type="email" value={uniDraft.contactEmail} onChange={(e) => setUniDraft((d) => ({ ...d, contactEmail: e.target.value }))}/>
              </label>
              <label className="admin-field">
                {at("universities.contactPhone")}
                <input value={uniDraft.contactPhone} onChange={(e) => setUniDraft((d) => ({ ...d, contactPhone: e.target.value }))}/>
              </label>
              <label className="admin-field admin-field-wide">
                {at("universities.website")}
                <input type="url" value={uniDraft.website} onChange={(e) => setUniDraft((d) => ({ ...d, website: e.target.value }))} placeholder="https://"/>
              </label>
              <label className="admin-field admin-field-wide">
                {at("scholarships.description")}
                <textarea rows={3} value={uniDraft.description} onChange={(e) => setUniDraft((d) => ({ ...d, description: e.target.value }))}/>
              </label>
              {uniFormError && <p className="admin-field-error admin-field-wide" role="alert">{uniFormError}</p>}
              <div className="admin-form-actions">
                <button type="button" className="button button-outline" onClick={() => setUniEditorOpen(false)}>{at("common.cancel")}</button>
                <button type="submit" className="button button-gold">{at("common.save")}</button>
              </div>
            </form>
          </section>
        </div>)}

      {viewingUni && (<div className="admin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget)
            setViewingUni(null); }}>
          <section className="admin-modal admin-opportunity-details" role="dialog" aria-modal="true" aria-labelledby="uni-view-title">
            <header className="admin-modal-header">
              <div>
                <span className="admin-module-eyebrow">{viewingUni.code}</span>
                <h2 id="uni-view-title">{viewingUni.name}</h2>
              </div>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setViewingUni(null)}>
                <X size={18}/>
              </button>
            </header>
            {(() => {
                const stats = uniStats(viewingUni);
                const history = portalState.universityAdmins.filter((a) => a.universityId === viewingUni.id);
                const activities = portalState.auditLogs.filter((l) => l.universityId === viewingUni.id).slice(0, 6);
                return (<>
                  <dl className="admin-opportunity-detail-grid">
                    <div><dt>{at("universities.location")}</dt><dd>{viewingUni.location} ({viewingUni.region})</dd></div>
                    <div><dt>{at("common.status")}</dt><dd><span className={`admin-status-badge status-${viewingUni.status}`}>{at(`accounts.${viewingUni.status}`)}</span></dd></div>
                    <div><dt>{at("universities.contactEmail")}</dt><dd>{viewingUni.contactEmail || "—"}</dd></div>
                    <div><dt>{at("universities.contactPhone")}</dt><dd>{viewingUni.contactPhone || "—"}</dd></div>
                    <div className="admin-detail-wide"><dt>{at("scholarships.description")}</dt><dd>{viewingUni.description || "—"}</dd></div>
                    <div><dt>{at("nav.users")}</dt><dd>{stats.affiliatedUsers}</dd></div>
                    <div><dt>{at("collab.activeShort")}</dt><dd>{stats.activeCollabs} ({stats.pendingCollabs} {at("collab.status.pending")})</dd></div>
                  </dl>
                  <div className="admin-subsection">
                    <h3>{at("universities.appointmentHistory")}</h3>
                    {history.length ? (<ul className="admin-compact-list">
                        {history.map((item) => (<li key={item.id}>
                            <strong>{item.name}</strong> ({item.email}) ·{" "}
                            <span className={`admin-status-badge status-${item.status}`}>{item.status}</span>
                            {item.endReason && <small> — {item.endReason}</small>}
                          </li>))}
                      </ul>) : <p className="admin-muted-inline">{at("universities.unassigned")}</p>}
                  </div>
                  <div className="admin-subsection">
                    <h3>{at("universities.recentActivities")}</h3>
                    {activities.length ? (<ul className="admin-compact-list">
                        {activities.map((entry) => (<li key={entry.id}>
                            <strong>{entry.action}</strong> — {entry.actor} · {formatDate(entry.at, { month: "short", day: "numeric", year: "numeric" })}
                          </li>))}
                      </ul>) : <p className="admin-muted-inline">{at("accounts.noActivity")}</p>}
                  </div>
                  <footer className="admin-form-actions">
                    <button className="button button-outline" onClick={() => setViewingUni(null)}>{at("common.close")}</button>
                    <button className="button button-gold" onClick={() => { const id = viewingUni.id; setViewingUni(null); openInviteModal(id); }}>
                      <MailPlus size={14}/>
                      {at("universities.inviteAdmin")}
                    </button>
                  </footer>
                </>);
            })()}
          </section>
        </div>)}

      {toggleUniTarget && (<div className="admin-modal-backdrop">
          <section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="uni-toggle-title">
            <header className="admin-modal-header">
              <h2 id="uni-toggle-title">
                {toggleUniTarget.status === "active" ? at("universities.deactivateTitle") : at("universities.activateTitle")}
              </h2>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setToggleUniTarget(null)}>
                <X size={18}/>
              </button>
            </header>
            <p>{at("universities.statusConfirmBody")}</p>
            <strong>{toggleUniTarget.name}</strong>
            <footer className="admin-form-actions">
              <button className="button button-outline" onClick={() => setToggleUniTarget(null)}>{at("common.cancel")}</button>
              <button className={`button ${toggleUniTarget.status === "active" ? "button-danger" : "button-gold"}`} onClick={confirmToggleUniversity}>
                {at("common.confirm")}
              </button>
            </footer>
          </section>
        </div>)}

      {inviteOpen && (<div className="admin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget)
            setInviteOpen(false); }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="invite-uadmin-title">
            <header className="admin-modal-header">
              <div>
                <span className="admin-module-eyebrow">{at("universities.adminsTitle")}</span>
                <h2 id="invite-uadmin-title">
                  {currentActiveForInvite ? at("universities.replaceAdminTitle") : at("universities.inviteAdmin")}
                </h2>
              </div>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setInviteOpen(false)}>
                <X size={18}/>
              </button>
            </header>
            <p className="admin-demo-notice">
              <ShieldCheck size={15}/>
              {at("universities.invitationFlowNotice")}
            </p>
            <form className="admin-scholarship-form admin-form-spaced" onSubmit={submitInvitation} noValidate>
              <label className="admin-field admin-field-wide">
                {at("universities.name")}
                <select value={inviteTargetUniId} onChange={(e) => setInviteTargetUniId(e.target.value)} required>
                  {portalState.universities.map((uni) => (<option key={uni.id} value={uni.id}>{uni.name} ({uni.code})</option>))}
                </select>
              </label>
              {currentActiveForInvite && (<div className="admin-field admin-field-wide admin-inline-callout">
                  <strong>{at("universities.currentActiveAdmin")}:</strong> {currentActiveForInvite.name} ({currentActiveForInvite.email})
                </div>)}
              <label className="admin-field">
                {at("common.name")}
                <input value={inviteName} onChange={(e) => setInviteName(e.target.value)} required/>
              </label>
              <label className="admin-field">
                {at("common.email")}
                <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required/>
              </label>
              <label className="admin-field">
                {at("auth.passwordLabel")}
                <input type="password" value={invitePassword} onChange={(e) => setInvitePassword(e.target.value)} autoComplete="new-password" minLength={8} required/>
              </label>
              <label className="admin-field">
                {at("mentorRegistration.phone")}
                <input type="tel" value={invitePhone} onChange={(e) => setInvitePhone(e.target.value)} autoComplete="tel" placeholder="+251..." required/>
              </label>
              <label className="admin-field admin-field-wide">
                {at("universities.roleTitle")}
                <input value={inviteTitle} onChange={(e) => setInviteTitle(e.target.value)}/>
              </label>
              {currentActiveForInvite && (<label className="admin-field admin-field-wide">
                  {at("universities.replaceReason")}
                  <textarea rows={2} value={inviteReplaceReason} onChange={(e) => setInviteReplaceReason(e.target.value)} required/>
                </label>)}
              <label className="admin-field admin-field-wide">
                {at("universities.invitationNote")}
                <textarea rows={2} value={inviteNote} onChange={(e) => setInviteNote(e.target.value)}/>
              </label>
              {inviteError && <p className="admin-field-error admin-field-wide" role="alert">{inviteError}</p>}
              <div className="admin-form-actions">
                <button type="button" className="button button-outline" onClick={() => setInviteOpen(false)}>{at("common.cancel")}</button>
                <button type="submit" className="button button-gold" disabled={inviteBusy}>
                  <MailPlus size={14}/>
                  {inviteBusy ? at("mentorRegistration.creating") : at("universities.sendInvitation")}
                </button>
              </div>
            </form>
          </section>
        </div>)}

      {deactivateAdminTarget && (<div className="admin-modal-backdrop">
          <section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="deactivate-uadmin-title">
            <header className="admin-modal-header">
              <h2 id="deactivate-uadmin-title">{at("accounts.deactivateTitle")}</h2>
              <button className="admin-icon-action" aria-label={at("common.close")} onClick={() => setDeactivateAdminTarget(null)}>
                <X size={18}/>
              </button>
            </header>
            <p>{at("universities.deactivateAdminBody")}</p>
            <strong>{deactivateAdminTarget.name}</strong>
            <label className="admin-field admin-field-wide admin-form-spaced">
              {at("accounts.reason")}
              <textarea rows={3} value={deactivateReason} onChange={(e) => { setDeactivateReason(e.target.value); setDeactivateError(""); }} required/>
            </label>
            {deactivateError && <p className="admin-field-error">{deactivateError}</p>}
            <footer className="admin-form-actions">
              <button className="button button-outline" onClick={() => setDeactivateAdminTarget(null)}>{at("common.cancel")}</button>
              <button className="button button-danger" onClick={confirmDeactivateAdmin}>{at("common.deactivate")}</button>
            </footer>
          </section>
        </div>)}
    </div>);
}
