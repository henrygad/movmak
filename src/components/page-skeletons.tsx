import { Skeleton } from "@/components/ui/skeleton";

type Kind =
  | "admin-visits" | "admin-members" | "admin-invitations" | "admin-member-detail" | "admin-reports" | "admin-settings" | "admin-organization" | "admin-contact" | "admin-account" | "admin-policies" | "admin-restrictions" | "admin-security-reports" | "admin-audit" | "admin-vehicles" | "admin-resident-access" | "admin-notifications" | "visit-detail"
  | "security-scan" | "security-new" | "security-inside" | "security-locations" | "security-vehicles" | "security-visits" | "security-residents" | "security-resident-access" | "security-notifications" | "security-profile" | "security-settings"
  | "resident-profile" | "resident-residence" | "resident-visitors" | "resident-invite" | "resident-family" | "resident-reports" | "resident-vehicles" | "resident-notifications" | "resident-settings";

const widths = ["w-full", "w-11/12", "w-4/5", "w-2/3", "w-3/5"] as const;
function Rows({ count = 4, className = "" }: { count?: number; className?: string }) {
  return <div className={`grid gap-3 ${className}`}>{Array.from({ length: count }, (_, index) => <div key={index} className="flex min-h-16 items-center gap-3 rounded-xl border border-stone-200 bg-white/60 p-4"><Skeleton className="size-10 shrink-0 rounded-xl" /><div className="min-w-0 flex-1 space-y-2"><Skeleton className={`h-4 ${widths[index % widths.length]}`} /><Skeleton className={`h-3 ${widths[(index + 2) % widths.length]}`} /></div><Skeleton className="h-8 w-20 shrink-0 rounded-lg" /></div>)}</div>;
}
function Fields({ count = 4 }: { count?: number }) {
  return <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: count }, (_, i) => <div key={i} className={count === 5 && i === 0 ? "sm:col-span-2" : ""}><Skeleton className="mb-2 h-3 w-24" /><Skeleton className="h-11 w-full rounded-lg" /></div>)}</div>;
}
function Header({ title = "", copy = true }: { title?: string; copy?: boolean }) {
  return <div className="mb-5 space-y-2"><Skeleton className={`h-7 ${title ? "w-48" : "w-56"}`} />{copy ? <Skeleton className="h-4 w-3/4 max-w-lg" /> : null}</div>;
}
function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card ${className}`}><Skeleton className="mb-5 h-5 w-40" />{children}</section>;
}
function Table({ rows = 5 }: { rows?: number }) {
  return <div className="overflow-hidden rounded-xl border border-stone-200 bg-white/70"><div className="grid grid-cols-4 gap-3 border-b border-stone-200 bg-stone-50 p-4">{[0, 1, 2, 3].map((i) => <Skeleton className="h-3 w-20 max-w-full" key={i} />)}</div>{Array.from({ length: rows }, (_, i) => <div key={i} className="grid grid-cols-4 gap-3 border-b border-stone-100 p-4 last:border-0">{[0, 1, 2, 3].map((j) => <Skeleton className="h-4 w-24 max-w-full" key={j} />)}</div>)}</div>;
}

export function PageSkeleton({ kind }: { kind: Kind }) {
  const main = (content: React.ReactNode) => <main className="content-shell" aria-busy="true" aria-live="polite" aria-label="Loading page">{content}</main>;
  const dataPage = (title: string, withFilters = true) => main(<><Header title={title} />{withFilters ? <Panel><Fields count={5} /><div className="mt-4 flex gap-3"><Skeleton className="h-10 w-28 rounded-lg" /><Skeleton className="h-10 w-20 rounded-lg" /></div></Panel> : null}<div className="mt-5"><Table /></div></>);
  const formPage = (title: string, fields = 4, extra = false) => main(<><Header title={title} /><Panel><Fields count={fields} /><Skeleton className="mt-5 h-11 w-36 rounded-lg" /></Panel>{extra ? <Panel className="mt-5"><Rows count={2} /></Panel> : null}</>);

  switch (kind) {
    case "admin-visits": case "admin-audit": case "security-visits": case "security-residents": return dataPage("Visit records");
    case "admin-members": return main(<><Header title="Members" /><Panel><div className="mb-4 flex gap-3"><Skeleton className="h-10 w-72 rounded-lg" /><Skeleton className="h-10 w-32 rounded-lg" /></div><Rows count={5} /></Panel></>);
    case "admin-invitations": return main(<><Header title="Join links and pending members" /><div className="mb-5 flex gap-2"><Skeleton className="h-10 w-28 rounded-lg" /><Skeleton className="h-10 w-36 rounded-lg" /></div><Panel><Fields count={3} /><Skeleton className="mt-5 h-10 w-36 rounded-lg" /></Panel><Panel className="mt-5"><Rows count={2} /></Panel></>);
    case "admin-member-detail": return main(<><Skeleton className="mb-5 h-10 w-36 rounded-lg" /><section className="card flex items-center gap-4"><Skeleton className="size-16 shrink-0 rounded-2xl" /><div className="flex-1"><Skeleton className="h-3 w-36" /><Skeleton className="mt-2 h-7 w-56 max-w-full" /><Skeleton className="mt-3 h-6 w-40 rounded-full" /></div><Skeleton className="h-10 w-36 rounded-lg" /></section><div className="mt-5 grid gap-4 xl:grid-cols-2">{[0, 1, 2].map((section) => <Panel key={section}><div className="mb-5 flex items-center gap-3"><Skeleton className="size-10 rounded-xl" /><div><Skeleton className="h-5 w-40" /><Skeleton className="mt-2 h-3 w-56 max-w-full" /></div></div><div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3, 4, 5].map((item) => <div className="rounded-xl border border-stone-200 p-3" key={item}><Skeleton className="h-3 w-28" /><Skeleton className="mt-3 h-4 w-36 max-w-full" /></div>)}</div></Panel>)}</div></>);
    case "admin-reports": return main(<><Header title="Reports" /><div className="mb-5 grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <div className="card" key={i}><Skeleton className="h-4 w-24" /><Skeleton className="mt-4 h-8 w-14" /></div>)}</div><Panel><Fields count={5} /><Skeleton className="mt-4 h-10 w-36 rounded-lg" /></Panel><div className="mt-5"><Table /></div></>);
    case "admin-security-reports": case "admin-notifications": case "security-notifications": case "resident-notifications": return main(<><Header title="Updates" /><Panel><Rows count={5} /></Panel></>);
    case "admin-vehicles": case "admin-restrictions": case "admin-resident-access": return main(<><Header title="Management" /><Panel><Fields count={kind === "admin-resident-access" ? 3 : 4} /><Skeleton className="mt-5 h-10 w-36 rounded-lg" /></Panel><Panel className="mt-5"><Rows count={4} /></Panel></>);
    case "admin-settings": return main(<><Header title="Settings" /><div className="grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3].map((item) => <Panel key={item}><Skeleton className="size-11 rounded-xl" /><Skeleton className="mt-4 h-5 w-36" /><Skeleton className="mt-3 h-4 w-full" /><Skeleton className="mt-2 h-4 w-4/5" /><Skeleton className="mt-5 h-4 w-28" /></Panel>)}</div></>);
    case "admin-organization": return main(<><Header title="Organization" /><div className="grid gap-5 xl:grid-cols-[minmax(260px,.75fr)_minmax(0,1.25fr)]"><Panel><Skeleton className="mx-auto aspect-square w-28 rounded-2xl" /><Skeleton className="mx-auto mt-4 h-4 w-40" /><Skeleton className="mx-auto mt-2 h-3 w-52" /><Skeleton className="mx-auto mt-5 h-10 w-32 rounded-lg" /></Panel><Panel><Fields count={6} /><Skeleton className="mt-5 h-10 w-40 rounded-lg" /></Panel></div></>);
    case "admin-contact": return main(<><Header title="Contact details" /><Panel><Fields count={2} /><Skeleton className="mt-5 h-10 w-40 rounded-lg" /></Panel></>);
    case "admin-account": return main(<><Header title="Account" /><Panel><Skeleton className="h-5 w-48" /><Skeleton className="mt-3 h-4 w-64" /><Skeleton className="mt-3 h-4 w-3/4" /><Skeleton className="mt-6 h-px w-full" /><Skeleton className="mt-5 h-10 w-28 rounded-lg" /></Panel></>);
    case "security-profile": return formPage("Profile details", 3, true);
    case "admin-policies": return main(<><Header title="Policies" /><div className="grid gap-5 xl:grid-cols-2"><Panel><Fields count={4} /></Panel><Panel><Fields count={2} /><Skeleton className="mt-4 h-4 w-40" /><Rows count={4} /></Panel></div><Skeleton className="ml-auto mt-5 h-10 w-36 rounded-lg" /></>);
    case "visit-detail": return main(<><Header title="Visit details" /><div className="grid gap-4 lg:grid-cols-2">{["Visitor details", "Resident details", "Security record", "Entry and exit"].map((label) => <Panel key={label}><Skeleton className="mb-4 h-4 w-32" /><div className="grid grid-cols-2 gap-4">{[0, 1, 2, 3].map((i) => <div key={i}><Skeleton className="mb-2 h-3 w-20" /><Skeleton className="h-4 w-28" /></div>)}</div></Panel>)}</div></>);
    case "security-scan": return main(<><Header title="Scan pass" /><Panel><Skeleton className="mx-auto aspect-square w-full max-w-md rounded-2xl" /><Skeleton className="mx-auto mt-4 h-11 w-44 rounded-lg" /><Skeleton className="mx-auto mt-4 h-4 w-56" /></Panel></>);
    case "security-new": return main(<><Header title="Register a visitor" /><div className="grid gap-5 lg:grid-cols-[1fr_300px]"><Panel><Fields count={5} /><Skeleton className="mt-5 h-11 w-36 rounded-lg" /></Panel><Panel><Rows count={2} /></Panel></div></>);
    case "security-inside": return dataPage("Visitors currently inside");
    case "security-locations": case "security-vehicles": return main(<><Header title="Review queue" /><Panel><Rows count={4} /></Panel></>);
    case "security-resident-access": return main(<><Header title="Resident pass" /><Panel><Skeleton className="mx-auto h-12 w-64 rounded-lg" /><Skeleton className="mx-auto mt-4 h-11 w-40 rounded-lg" /></Panel></>);
    case "security-settings": return formPage("Settings", 3, true);
    case "resident-profile": return formPage("Personal details", 3);
    case "resident-residence": return formPage("Residence details", 5, true);
    case "resident-visitors": return main(<><Header title="Visitors" /><div className="mb-5 grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <Skeleton className="h-11 rounded-lg" key={i} />)}</div><div className="grid gap-4 lg:grid-cols-2"><Panel><Fields count={3} /><Skeleton className="mt-4 h-10 w-36 rounded-lg" /></Panel><Panel><Rows count={2} /></Panel></div></>);
    case "resident-invite": return main(<><Header title="Invite a visitor" /><Panel><Fields count={4} /><Skeleton className="mt-4 h-10 w-36 rounded-lg" /></Panel></>);
    case "resident-family": return main(<><Header title="Family access" /><Panel><Fields count={3} /><Skeleton className="mt-4 h-10 w-36 rounded-lg" /></Panel><Panel className="mt-5"><Rows count={3} /></Panel></>);
    case "resident-reports": return formPage("Report a security concern", 4, true);
    case "resident-vehicles": return main(<><Header title="Your vehicles" /><Panel><Fields count={5} /><Skeleton className="mt-4 h-10 w-36 rounded-lg" /></Panel><Panel className="mt-5"><Rows count={3} /></Panel></>);
    case "resident-settings": return main(<><Header title="Settings" /><Panel><Rows count={3} /></Panel></>);
  }
}
