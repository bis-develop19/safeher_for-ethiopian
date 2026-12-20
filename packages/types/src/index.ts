import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";

export type AppRole = "user" | "mentor" | "admin";

export type AppRouteConfig = {
  role: AppRole;
  routes: readonly string[];
};

export type DashboardModalType = "report" | "new-session" | "new-material" | "invite" | "profile" | null;

export type DashboardHomeProps = {
  name: string;
  go: (path: string) => void;
  openModal: (modal: DashboardModalType) => void;
  showToast: (message: string) => void;
  toggleSaved: (title: string) => void;
  saved: string[];
};

export type DashboardSidebarProps = {
  route: string;
  go: (path: string) => void;
  mobileNav: boolean;
  signOut: () => void;
};

export type DashboardHeaderProps = {
  role: AppRole;
  pageTitle: string;
  search: string;
  setSearch: (value: string) => void;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  userEmail: string;
  onHome: () => void;
  onProfile: () => void;
  onMobileMenu: () => void;
};

export type DashboardComponents = {
  Home: ComponentType<DashboardHomeProps>;
  Sidebar: ComponentType<DashboardSidebarProps>;
  Header: ComponentType<DashboardHeaderProps>;
};

export type Pillar = {
  id: string;
  titleKey: string;
  descriptionKey: string;
  icon: LucideIcon;
  color: string;
  metricKey: string;
  detailKey: string;
};
