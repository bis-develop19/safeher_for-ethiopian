import React from "react";
import { createRoot } from "react-dom/client";
import { PlatformApp } from "@safeher/ui";
import i18n, { supportedLanguages } from "@safeher/i18n";
import { applicationConfig } from "./routes";
import { userTranslations } from "./user-translations";
import { UserDashboard } from "../../../src/dashboards/user/UserDashboard";
import { UserHeader } from "../../../src/dashboards/user/UserHeader";
import { UserSidebar } from "../../../src/dashboards/user/UserSidebar";
import "../../../src/dashboards/user/user.css";
import "../../../src/styles.css";

for (const language of supportedLanguages) {
  i18n.addResourceBundle(language, "user", userTranslations[language], true, true);
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <PlatformApp config={applicationConfig} components={{ Home: UserDashboard, Header: UserHeader, Sidebar: UserSidebar }} />
  </React.StrictMode>,
);
