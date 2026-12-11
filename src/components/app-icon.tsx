import type { SVGProps } from "react";

export type AppIconName =
  | "overview" | "visitors" | "members" | "resident-access" | "vehicles"
  | "security-reports" | "restrictions" | "audit" | "reports" | "settings"
  | "building" | "bell" | "calendar" | "inside" | "exit" | "pending"
  | "arrow-right" | "user-plus" | "printer" | "gate" | "security";

type Props = Omit<SVGProps<SVGSVGElement>, "name"> & { name: AppIconName; size?: number };

export function AppIcon({ name, size = 24, ...props }: Props) {
  const common = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeWidth: 1.8 };
  const paths: Record<AppIconName, React.ReactNode> = {
    overview: <><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
    visitors: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6M18 13a4 4 0 0 1 3 4v2"/></>,
    members: <><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20v-2a5 5 0 0 1 5-5h1a5 5 0 0 1 5 5v2M14 14a4.5 4.5 0 0 1 7.5 3.5V20"/></>,
    "resident-access": <><path d="M12 3 4.5 6v5.5c0 4.5 3 7.7 7.5 9.5 4.5-1.8 7.5-5 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-5"/></>,
    vehicles: <><path d="m5 16-1 2v2M19 16l1 2v2M4 16h16l-1.5-6a2 2 0 0 0-2-1.5h-9A2 2 0 0 0 5.5 10L4 16Z"/><path d="M6 16v3h12v-3M7.5 13h.01M16.5 13h.01"/></>,
    "security-reports": <><path d="M7 4h10v3H7zM6 6H4v15h16V6h-2"/><path d="M8 11h8M8 15h8M8 19h5"/></>,
    restrictions: <><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></>,
    audit: <><path d="m12 3-8 4 8 4 8-4-8-4Z"/><path d="m4 12 8 4 8-4M4 17l8 4 8-4"/></>,
    reports: <><path d="M4 20V12M9 20V7M14 20v-5M19 20V3M2 20h20"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>,
    building: <><path d="M4 21V5l8-2v18M12 8h8v13M2 21h20M7 8h2M7 12h2M7 16h2M15 11h2M15 15h2"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    inside: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 8v8M14 13l3 3 3-3"/></>,
    exit: <><path d="M10 5H5v14h5M14 8l4 4-4 4M8 12h10"/></>,
    pending: <><rect x="4" y="3" width="13" height="18" rx="2"/><path d="M8 8h5M8 12h4"/><circle cx="17" cy="17" r="4"/><path d="M17 15v2l1.4 1"/></>,
    "arrow-right": <><path d="M5 12h14M14 7l5 5-5 5"/></>,
    "user-plus": <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M19 8v6M16 11h6"/></>,
    printer: <><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/></>,
    gate: <><path d="M4 21V8l15-4v4L4 12M8 11v10M18 8v13M4 16h14"/></>,
    security: <><path d="M12 3 5 6v5c0 4.6 2.8 8 7 10 4.2-2 7-5.4 7-10V6l-7-3Z"/><circle cx="12" cy="10" r="2"/><path d="M8.5 16a4 4 0 0 1 7 0"/></>,
  };
  return <svg aria-hidden="true" height={size} viewBox="0 0 24 24" width={size} {...common} {...props}>{paths[name]}</svg>;
}
