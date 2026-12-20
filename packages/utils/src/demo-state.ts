export type DemoAccountRole = "user" | "mentor";
export type DemoAccountStatus = "active" | "inactive" | "pending" | "suspended";
export type DemoScholarshipStatus = "draft" | "published";
export type DemoOpportunityCategory = "Scholarship" | "Fellowship" | "Internship" | "Employment" | "Other";

export interface DemoScholarship {
  id: string;
  category: DemoOpportunityCategory;
  title: string;
  organization: string;
  description: string;
  eligibility: string;
  country: string;
  studyLevel: "Undergraduate" | "Masters" | "PhD";
  fieldOfStudy: string;
  fundingType: "Full" | "Partial";
  openingDate: string;
  deadline: string;
  imageDataUrl: string;
  officialUrl: string;
  applicationUrl: string;
  contactEmail: string;
  status: DemoScholarshipStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  institution: string;
  role: DemoAccountRole;
  status: DemoAccountStatus;
  registrationDate: string;
  deactivationReason?: string;
}

export interface AdminDemoActivity {
  id: string;
  accountId: string;
  accountName: string;
  accountRole: DemoAccountRole;
  action: "activated" | "deactivated" | "suspended";
  reason: string;
  createdAt: string;
}

export interface SafeherDemoState {
  scholarships: DemoScholarship[];
  accounts: DemoAccount[];
  accountActivity: AdminDemoActivity[];
}

export const safeherDemoStateEvent = "safeher:demo-state-change";
const storageKey = "safeher-admin-demo-state";

const initialAccounts: DemoAccount[] = [
  { id: "user-abeba", name: "Abeba Tesfaye", email: "abeba@example.org", institution: "Addis Ababa University", role: "user", status: "active", registrationDate: "2026-03-14" },
  { id: "user-mekdes", name: "Mekdes Abebe", email: "mekdes.a@example.org", institution: "Addis Ababa University", role: "user", status: "active", registrationDate: "2026-04-02" },
  { id: "user-selam", name: "Selam Kassa", email: "selam.k@example.org", institution: "Hawassa University", role: "user", status: "pending", registrationDate: "2026-12-17" },
  { id: "mentor-hana", name: "Dr. Hana Bekele", email: "mentor@example.org", institution: "Addis Ababa University", role: "mentor", status: "active", registrationDate: "2026-02-20" },
  { id: "mentor-rahel", name: "Rahel Girma", email: "rahel.g@example.org", institution: "Adama Science University", role: "mentor", status: "active", registrationDate: "2026-05-09" },
  { id: "mentor-sara", name: "Sara Tadesse", email: "sara.t@example.org", institution: "Hawassa University", role: "mentor", status: "pending", registrationDate: "2026-12-15" },
];

const emptyState = (): SafeherDemoState => ({
  scholarships: [],
  accounts: initialAccounts.map((account) => ({ ...account })),
  accountActivity: [],
});

function isDemoState(value: unknown): value is SafeherDemoState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Record<string, unknown>;
  return Array.isArray(state.scholarships)
    && Array.isArray(state.accounts)
    && Array.isArray(state.accountActivity);
}

export function readSafeherDemoState(): SafeherDemoState {
  const stored = window.localStorage.getItem(storageKey);
  if (!stored) return emptyState();

  try {
    const parsed: unknown = JSON.parse(stored);
    if (isDemoState(parsed)) return parsed;
    console.error("SAFEHER demo state has an unexpected shape; using fresh demo data.");
  } catch (error) {
    console.error("SAFEHER demo state could not be read; using fresh demo data.", error);
  }
  return emptyState();
}

export function writeSafeherDemoState(state: SafeherDemoState): void {
  window.localStorage.setItem(storageKey, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent(safeherDemoStateEvent, { detail: state }));
}

export function updateSafeherDemoState(
  update: (state: SafeherDemoState) => SafeherDemoState,
): SafeherDemoState {
  const next = update(readSafeherDemoState());
  writeSafeherDemoState(next);
  return next;
}
