import type { ReactNode } from "react";
import { SettingsNavigation } from "./settings-navigation";

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return <><div className="content-shell pb-0"><SettingsNavigation /></div>{children}</>;
}
