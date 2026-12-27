import { PlatformApp } from "@safeher/ui";
import i18n, { supportedLanguages } from "@safeher/i18n";
import { applicationConfig } from "./routes";
import { userTranslations } from "./user-translations";
import { UserDashboard } from "./dashboards/user/UserDashboard";
import { UserHeader } from "./dashboards/user/UserHeader";
import { UserSidebar } from "./dashboards/user/UserSidebar";
import "./dashboards/user/user.css";
import "../../packages/ui/src/styles.css";
for (const language of supportedLanguages) {
    i18n.addResourceBundle(language, "user", userTranslations[language], true, true);
}
export function App() {
    return <PlatformApp config={applicationConfig} components={{ Home: UserDashboard, Header: UserHeader, Sidebar: UserSidebar }}/>;
}
