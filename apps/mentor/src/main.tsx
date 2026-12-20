import React from "react";
import { createRoot } from "react-dom/client";
import i18n, { supportedLanguages } from "@safeher/i18n";
import { mentorTranslations } from "./mentor-translations";
import { MentorApp } from "./MentorApp";
import "../../../src/dashboards/mentor/mentor.css";
import "../../../src/styles.css";
import "./mentor-app.css";

for (const language of supportedLanguages) {
  i18n.addResourceBundle(language, "mentor", mentorTranslations[language], true, true);
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MentorApp />
  </React.StrictMode>,
);
