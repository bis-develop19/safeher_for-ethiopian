export type AdminTier = "main" | "university";

export type MainAdminSection =
  | "dashboard"
  | "universities"
  | "university-admins"
  | "users"
  | "mentors"
  | "collaborations"
  | "scholarships"
  | "protection"
  | "notifications"
  | "analytics"
  | "audit-logs"
  | "settings";

export type UniversityAdminSection =
  | "dashboard"
  | "university-profile"
  | "mentor-directory"
  | "invite-mentor"
  | "mentor-requests"
  | "my-collaborations"
  | "messages"
  | "meetings"
  | "mentor-performance"
  | "collaboration-reports"
  | "notifications"
  | "settings";

export type AdminSection = MainAdminSection | UniversityAdminSection;

export type UniversityStatus = "active" | "inactive";

export interface UniversityRecord {
  id: string;
  name: string;
  code: string;
  location: string;
  region: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  website: string;
  status: UniversityStatus;
  publishedActivitiesCount: number;
  createdAt: string;
  updatedAt: string;
}

export type UniversityAdminStatus = "invited" | "active" | "inactive" | "replaced";

export interface UniversityAdminAssignment {
  id: string;
  universityId: string;
  name: string;
  email: string;
  title: string;
  status: UniversityAdminStatus;
  invitedBy: string;
  invitedAt: string;
  activatedAt?: string;
  endedAt?: string;
  endReason?: string;
  invitationNote?: string;
}

export interface MentorProfileMeta {
  mentorId: string;
  expertise: string;
  subjects: string;
  qualifications: string;
  experienceYears: number;
  availability: string;
  bio: string;
}

export interface ScholarshipMeta {
  scholarshipId: string;
  targetAudience: string;
  benefits: string;
  requiredDocuments: string;
  archived: boolean;
}

export type CollaborationStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "moreInformation"
  | "withdrawn"
  | "cancelled"
  | "ended";

export type CollaborationInitiator = "university" | "mentor";

export interface CollaborationHistoryEvent {
  id: string;
  actor: string;
  action: string;
  fromStatus?: CollaborationStatus;
  toStatus?: CollaborationStatus;
  note?: string;
  at: string;
}

export interface CollaborationRecord {
  id: string;
  universityId: string;
  mentorId: string;
  mentorName: string;
  initiatedBy: CollaborationInitiator;
  purpose: string;
  teachingArea: string;
  proposedSchedule: string;
  supportOffered: string;
  availability: string;
  message: string;
  status: CollaborationStatus;
  createdAt: string;
  updatedAt: string;
  tutorialPlans: string[];
  learningMaterials: string[];
  sessionsSummary: string[];
  studentProgressNote: string;
  evaluationNote: string;
  evaluationRating?: number;
  history: CollaborationHistoryEvent[];
}

export type MeetingStatus = "scheduled" | "completed" | "cancelled";

export interface CollaborationMeeting {
  id: string;
  collaborationId: string;
  universityId: string;
  mentorId: string;
  mentorName: string;
  title: string;
  date: string;
  time: string;
  durationMinutes: number;
  locationOrLink: string;
  agenda: string;
  status: MeetingStatus;
  createdAt: string;
}

export interface CollaborationMessage {
  id: string;
  collaborationId: string;
  universityId: string;
  mentorId: string;
  senderRole: "university-admin" | "mentor";
  senderName: string;
  body: string;
  sentAt: string;
  status: "recorded-local";
  flagged?: boolean;
  flagReason?: string;
}

export type AdminNotificationScope = "main" | "university";
export type AdminNotificationKind =
  | "invitation"
  | "mentor-request"
  | "message"
  | "meeting"
  | "university"
  | "account"
  | "scholarship"
  | "protection";

export interface AdminNotification {
  id: string;
  scope: AdminNotificationScope;
  universityId?: string;
  kind: AdminNotificationKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export type AuditCategory =
  | "university"
  | "university-admin"
  | "user"
  | "mentor"
  | "scholarship"
  | "collaboration"
  | "protection"
  | "communication"
  | "auth";

export interface AdminAuditEntry {
  id: string;
  category: AuditCategory;
  action: string;
  actor: string;
  actorTier: AdminTier;
  targetType: string;
  targetId: string;
  targetName: string;
  universityId?: string;
  previousStatus?: string;
  newStatus?: string;
  details?: string;
  at: string;
}

export interface AdminPortalState {
  universities: UniversityRecord[];
  universityAdmins: UniversityAdminAssignment[];
  mentorMeta: Record<string, MentorProfileMeta>;
  scholarshipMeta: Record<string, ScholarshipMeta>;
  collaborations: CollaborationRecord[];
  meetings: CollaborationMeeting[];
  messages: CollaborationMessage[];
  notifications: AdminNotification[];
  auditLogs: AdminAuditEntry[];
}

export interface AdminSession {
  email: string;
  name: string;
  tier: AdminTier;
  universityId?: string;
}
