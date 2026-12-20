import { DashboardHeader } from "../../../../packages/ui/src/DashboardHeader";
import type { DashboardHeaderProps } from "@safeher/types";

export function UserHeader(props: DashboardHeaderProps) {
  return <DashboardHeader {...props} role="user" />;
}
