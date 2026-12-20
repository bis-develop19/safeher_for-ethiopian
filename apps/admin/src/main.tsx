import React from "react";
import { createRoot } from "react-dom/client";
import { PlatformApp } from "@safeher/ui";
import i18n, { supportedLanguages } from "@safeher/i18n";
import { applicationConfig } from "./routes";
import { adminTranslations } from "./admin-translations";
import { AdminDashboard } from "../../../src/dashboards/admin/AdminDashboard";
import { AdminHeader } from "../../../src/dashboards/admin/AdminHeader";
import { AdminSidebar } from "../../../src/dashboards/admin/AdminSidebar";
import "../../../src/dashboards/admin/admin.css";
import "../../../src/styles.css";
import "./admin-modules.css";

for (const language of supportedLanguages) {
  i18n.addResourceBundle(language, "admin", adminTranslations[language], true, true);
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <PlatformApp config={applicationConfig} components={{ Home: AdminDashboard, Header: AdminHeader, Sidebar: AdminSidebar }} />
  </React.StrictMode>,
);
