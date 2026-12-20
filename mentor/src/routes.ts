import {
  BarChart3, ClipboardCheck, FileText, GraduationCap, LayoutDashboard,
  MessageCircle, Settings, ShieldCheck, UserRound, Users, Video, Bell, CalendarDays,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type MentorSection =
  | "dashboard"
  | "students"
  | "courses"
  | "lessons"
  | "materials"
  | "assessments"
  | "sessions"
  | "progress"
  | "messages"
  | "reviews"
  | "profile"
  | "notifications"
  | "settings";

export type MentorNavigationItem = {
  section: MentorSection;
  labelKey: string;
  icon: LucideIcon;
};

export const mentorNavigation: MentorNavigationItem[] = [
  { section: "dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { section: "students", labelKey: "nav.students", icon: Users },
  { section: "courses", labelKey: "nav.courses", icon: GraduationCap },
  { section: "lessons", labelKey: "nav.lessons", icon: Video },
  { section: "materials", labelKey: "nav.materials", icon: FileText },
  { section: "assessments", labelKey: "nav.assessments", icon: ClipboardCheck },
  { section: "sessions", labelKey: "nav.sessions", icon: CalendarDays },
  { section: "progress", labelKey: "nav.progress", icon: BarChart3 },
  { section: "messages", labelKey: "nav.messages", icon: MessageCircle },
  { section: "reviews", labelKey: "nav.reviews", icon: ShieldCheck },
  { section: "profile", labelKey: "nav.profile", icon: UserRound },
  { section: "notifications", labelKey: "nav.notifications", icon: Bell },
  { section: "settings", labelKey: "nav.settings", icon: Settings },
];

const mentorBasePath = import.meta.env.VITE_SAFEHER_STANDALONE === "true" ? "" : "/mentor";

export function mentorPath(section: MentorSection | "sign-in" | "create-account") {
  return `${mentorBasePath}/${section}`;
}

export function sectionFromPath(pathname: string): MentorSection | null {
  const cleanPath = pathname.replace(/\/index\.html$/, "").replace(/\/+$/, "");
  const sectionName = cleanPath.split("/").pop();
  return mentorNavigation.find((item) => item.section === sectionName)?.section ?? null;
}

export function isMentorPath(pathname: string) {
  if (mentorBasePath) return pathname === "/mentor" || pathname.startsWith("/mentor/");

  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  return cleanPath === "/"
    || cleanPath === "/sign-in"
    || cleanPath === "/create-account"
    || (cleanPath.startsWith("/") && !cleanPath.slice(1).includes("/") && sectionFromPath(cleanPath) !== null);
}
