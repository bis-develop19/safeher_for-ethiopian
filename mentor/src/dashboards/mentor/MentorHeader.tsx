import { DashboardHeader } from "../../../../packages/ui/src/DashboardHeader";
import type { DashboardHeaderProps } from "@safeher/types";

export function MentorHeader(props: DashboardHeaderProps) {
  return <DashboardHeader {...props} role="mentor" />;
}
