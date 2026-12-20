import { PlatformApp } from "@safeher/ui";
import i18n, { supportedLanguages } from "@safeher/i18n";
import { applicationConfig } from "./routes";
import { adminTranslations } from "./admin-translations";
import { AdminDashboard } from "./dashboards/admin/AdminDashboard";
import { AdminHeader } from "./dashboards/admin/AdminHeader";
import { AdminSidebar } from "./dashboards/admin/AdminSidebar";
import "./dashboards/admin/admin.css";
import "../../packages/ui/src/styles.css";
import "./admin-modules.css";

for (const language of supportedLanguages) {
  i18n.addResourceBundle(language, "admin", adminTranslations[language], true, true);
}

export function App() {
  return <PlatformApp config={applicationConfig} components={{ Home: AdminDashboard, Header: AdminHeader, Sidebar: AdminSidebar }} />;
}
