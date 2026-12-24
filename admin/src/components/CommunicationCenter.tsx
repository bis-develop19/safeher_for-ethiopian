import { useMemo, useState, type FormEvent } from "react";
import { Bell, CheckCheck, Flag, MessageCircle, Send, ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate, formatTime } from "@safeher/i18n";
import type { AdminPortalState, AdminSession } from "../admin-types";
import { adminActorLabel, getUniversityName, makeAdminId } from "../admin-store";

type MessagesProps = {
  portalState: AdminPortalState;
  session: AdminSession;
  initialCollabId?: string;
  onUpdatePortal: (updater: (state: AdminPortalState) => AdminPortalState) => void;
  showToast: (message: string) => void;
};

export function CommunicationCenter({
  portalState,
  session,
  initialCollabId,
  onUpdatePortal,
  showToast,
}: MessagesProps) {
  const { t: at } = useTranslation("admin");
  const actor = adminActorLabel(session);
  const universityId = session.universityId;

  const threads = useMemo(
    () => portalState.collaborations.filter(
      (c) => c.universityId === universityId && (c.status === "accepted" || c.status === "pending" || c.status === "moreInformation"),
    ),
    [portalState.collaborations, universityId],
  );

  const [selectedId, setSelectedId] = useState(() => initialCollabId || threads[0]?.id || "");
  const [draft, setDraft] = useState("");
  const activeThread = threads.find((c) => c.id === selectedId) || threads[0];

  const threadMessages = useMemo(
    () => activeThread
      ? portalState.messages
        .filter((m) => m.collaborationId === activeThread.id && m.universityId === universityId)
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt))
      : [],
    [activeThread, portalState.messages, universityId],
  );

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeThread || !universityId || !draft.trim()) return;
    const now = new Date().toISOString();
    onUpdatePortal((state) => ({
      ...state,
      messages: [
        ...state.messages,
        {
          id: makeAdminId("msg"),
          collaborationId: activeThread.id,
          universityId,
          mentorId: activeThread.mentorId,
          senderRole: "university-admin",
          senderName: actor,
          body: draft.trim(),
          sentAt: now,
          status: "recorded-local",
        },
      ],
      notifications: [
        {
          id: makeAdminId("notif"),
          scope: "university",
          universityId,
          kind: "message",
          title: at("comm.messageRecordedTitle"),
          body: `${activeThread.mentorName} — ${draft.trim().slice(0, 60)}`,
          createdAt: now,
          read: false,
        },
        ...state.notifications,
      ],
    }));
    setDraft("");
    showToast(at("comm.demoSentToast"));
  };

  const flagMessage = (messageId: string) => {
    const now = new Date().toISOString();
    onUpdatePortal((state) => ({
      ...state,
      messages: state.messages.map((m) =>
        m.id === messageId ? { ...m, flagged: true, flagReason: "Reported by University Admin (demo)." } : m,
      ),
      auditLogs: [
        {
          id: makeAdminId("audit"),
          category: "communication",
          action: "Message flagged for review",
          actor,
          actorTier: session.tier,
          targetType: "message",
          targetId: messageId,
          targetName: activeThread?.mentorName || "Collaboration thread",
          universityId,
          newStatus: "flagged",
          at: now,
        },
        ...state.auditLogs,
      ],
    }));
    showToast(at("comm.flaggedToast"));
  };

  return (
    <div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">{getUniversityName(portalState.universities, universityId)}</span>
          <h2>{at("uniNav.messages")}</h2>
          <p>{at("comm.subtitle")}</p>
        </div>
      </header>

      <p className="admin-demo-notice">
        <ShieldAlert size={15} />
        {at("comm.demoBackendNotice")}
      </p>

      <section className="panel admin-chat-layout">
        <div className="admin-chat-threads">
          {threads.length ? threads.map((thread) => (
            <button
              key={thread.id}
              className={`admin-chat-thread-btn ${activeThread?.id === thread.id ? "active" : ""}`}
              onClick={() => setSelectedId(thread.id)}
            >
              <strong>{thread.mentorName}</strong>
              <small>{thread.teachingArea}</small>
              <span className={`admin-status-badge status-${thread.status}`}>{at(`collab.status.${thread.status}`)}</span>
            </button>
          )) : (
            <div className="admin-empty-state compact">
              <MessageCircle size={20} />
              <p>{at("comm.noThreads")}</p>
            </div>
          )}
        </div>

        <div className="admin-chat-pane">
          {activeThread ? (
            <>
              <header className="admin-chat-header">
                <div>
                  <strong>{activeThread.mentorName}</strong>
                  <small>{activeThread.teachingArea} · {getUniversityName(portalState.universities, universityId)}</small>
                </div>
                <span className="admin-status-badge status-draft">{at("comm.localDemoLabel")}</span>
              </header>
              <div className="admin-chat-feed">
                {threadMessages.length ? threadMessages.map((msg) => (
                  <article
                    key={msg.id}
                    className={`admin-chat-msg ${msg.senderRole === "university-admin" ? "outgoing" : "incoming"}`}
                  >
                    <div className="admin-chat-msg-top">
                      <strong>{msg.senderName}</strong>
                      <time>{formatDate(msg.sentAt, { month: "short", day: "numeric" })} · {formatTime(msg.sentAt)}</time>
                    </div>
                    <p>{msg.body}</p>
                    <div className="admin-chat-msg-foot">
                      <span>{at("comm.recordedLocal")}</span>
                      {msg.flagged ? (
                        <span className="admin-status-badge status-suspended">{at("comm.flagged")}</span>
                      ) : msg.senderRole === "mentor" ? (
                        <button className="admin-text-action danger" onClick={() => flagMessage(msg.id)}>
                          <Flag size={12} /> {at("comm.report")}
                        </button>
                      ) : null}
                    </div>
                  </article>
                )) : (
                  <div className="admin-empty-state compact">
                    <p>{at("comm.startThread")}</p>
                  </div>
                )}
              </div>
              <form className="admin-chat-compose" onSubmit={sendMessage}>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={at("comm.placeholder")}
                  aria-label={at("comm.placeholder")}
                />
                <button className="button button-gold" type="submit">
                  <Send size={14} /> {at("comm.send")}
                </button>
              </form>
            </>
          ) : (
            <div className="admin-empty-state">
              <MessageCircle size={24} />
              <p>{at("comm.noThreads")}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

type NotificationsProps = {
  portalState: AdminPortalState;
  session: AdminSession;
  onUpdatePortal: (updater: (state: AdminPortalState) => AdminPortalState) => void;
};

export function NotificationsCenter({ portalState, session, onUpdatePortal }: NotificationsProps) {
  const { t: at } = useTranslation("admin");
  const visible = portalState.notifications.filter((n) =>
    session.tier === "main"
      ? n.scope === "main"
      : n.scope === "university" && n.universityId === session.universityId,
  );

  const markRead = (id: string) => {
    onUpdatePortal((state) => ({
      ...state,
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllRead = () => {
    onUpdatePortal((state) => ({
      ...state,
      notifications: state.notifications.map((n) => {
        const matches = session.tier === "main"
          ? n.scope === "main"
          : n.scope === "university" && n.universityId === session.universityId;
        return matches ? { ...n, read: true } : n;
      }),
    }));
  };

  return (
    <div className="admin-module-stack">
      <header className="admin-module-intro">
        <div>
          <span className="admin-module-eyebrow">
            {session.tier === "main" ? at("roles.mainAdmin") : getUniversityName(portalState.universities, session.universityId)}
          </span>
          <h2>{at("mainNav.notifications")}</h2>
          <p>{at("comm.notificationsSubtitle")}</p>
        </div>
        <button className="button button-outline" onClick={markAllRead} disabled={!visible.some((n) => !n.read)}>
          <CheckCheck size={15} /> {at("comm.markAllRead")}
        </button>
      </header>
      <section className="panel admin-module-panel">
        {visible.length ? (
          <ul className="protection-audit-list">
            {visible.map((notice) => (
              <li key={notice.id} className={notice.read ? "admin-notice-read" : "admin-notice-unread"}>
                <span className="protection-audit-icon"><Bell size={14} /></span>
                <div>
                  <strong>{notice.title}</strong>
                  <small>{notice.body}</small>
                </div>
                <div className="admin-notice-right">
                  <time>{formatDate(notice.createdAt, { month: "short", day: "numeric" })}</time>
                  {!notice.read && (
                    <button className="admin-text-action" onClick={() => markRead(notice.id)}>
                      {at("comm.markRead")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="admin-empty-state">
            <Bell size={24} />
            <p>{at("comm.noNotifications")}</p>
          </div>
        )}
      </section>
    </div>
  );
}
