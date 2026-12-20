import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardHeader } from "../../../packages/ui/src/DashboardHeader";
import type { DashboardHeaderProps } from "@safeher/types";
import { getAdminModule } from "../../../apps/admin/src/admin-navigation";

export function AdminHeader(props: DashboardHeaderProps) {
  const { t } = useTranslation("admin");
  const [module, setModule] = useState(getAdminModule);
  useEffect(() => {
    const sync = () => setModule(getAdminModule());
    window.addEventListener("popstate", sync);
    window.addEventListener("safeher:admin-module-change", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("safeher:admin-module-change", sync);
    };
  }, []);
  const pageTitle = module ? t(`nav.${module}`) : props.pageTitle;
  return <DashboardHeader {...props} pageTitle={pageTitle} role="admin" />;
}
