import Link from "next/link";
import { Bell, Car, ChevronRight, CircleHelp, History, MapPinCheck, ScanLine, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { requireActiveMembership } from "@/lib/auth/dal";
import { BackLink } from "@/components/back-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SignOutControl } from "./sign-out-control";

const settings = [
  { title: "Personal details", description: "Name, contact email, verified phone and private profile photo.", href: "/app/security/profile", icon: UserRound },
  { title: "Notification preferences", description: "Security alerts currently follow organization defaults.", href: null, icon: Bell },
  { title: "Privacy and access", description: "Your gate actions are attributed to your Security account.", href: null, icon: ShieldCheck },
  { title: "Help", description: "Contact your administrator when gate access or organization details are incorrect.", href: null, icon: CircleHelp },
] as const;

const securityTools = [
  { title: "Visit history", description: "Search expected, inside and completed visits.", href: "/app/security/visits", icon: History },
  { title: "Resident access", description: "Verify a temporary resident QR pass.", href: "/app/security/resident-access", icon: ScanLine },
  { title: "Resident records", description: "Review restricted resident entry and exit records.", href: "/app/security/residents", icon: UsersRound },
  { title: "Resident vehicles", description: "Physically verify registered vehicles.", href: "/app/security/vehicles", icon: Car },
  { title: "Resident locations", description: "Verify household addresses before approval.", href: "/app/security/locations", icon: MapPinCheck },
] as const;

export default async function SecuritySettingsPage() {
  await requireActiveMembership(["security"]);
  return <main className="content-shell">
    <BackLink className="mb-5" href="/app/security" label="Back to gate desk" />
    <section className="card"><p className="eyebrow">Security workspace</p><h1 className="title">Settings</h1><p className="copy">Manage your account, open additional Security tools, and control this device session.</p></section>
    <div className="mt-6"><p className="eyebrow">Security tools</p><h2 className="section-heading mt-2">Operations and records</h2></div>
    <section className="mt-4 grid gap-4 sm:grid-cols-2">
      {securityTools.map((item) => <Card className="border-white/90 bg-white/65 py-0 shadow-lg ring-black/5 backdrop-blur-xl" key={item.title}><CardHeader className="border-b border-black/5 py-4"><div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><item.icon className="size-5" /></span><div><CardTitle>{item.title}</CardTitle><CardDescription className="mt-1">{item.description}</CardDescription></div></div></CardHeader><CardContent className="py-3"><Link className="flex items-center justify-between text-sm font-semibold text-emerald-800" href={item.href}>Open tool <ChevronRight className="size-4" /></Link></CardContent></Card>)}
    </section>
    <div className="mt-7"><p className="eyebrow">Account</p><h2 className="section-heading mt-2">Preferences and support</h2></div>
    <section className="mt-6 grid gap-4 sm:grid-cols-2">
      {settings.map((item) => <Card className="border-white/90 bg-white/65 py-0 shadow-lg ring-black/5 backdrop-blur-xl" key={item.title}><CardHeader className="border-b border-black/5 py-4"><div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><item.icon className="size-5" /></span><div><CardTitle>{item.title}</CardTitle><CardDescription className="mt-1">{item.description}</CardDescription></div></div></CardHeader>{item.href ? <CardContent className="py-3"><Link className="flex items-center justify-between text-sm font-semibold text-emerald-800" href={item.href}>Open settings <ChevronRight className="size-4" /></Link></CardContent> : null}</Card>)}
    </section>
    <Card className="mt-6 border-red-200/70 bg-white/65 shadow-lg ring-black/5 backdrop-blur-xl"><CardHeader><CardTitle>Device session</CardTitle><CardDescription>Always sign out before handing this device to another officer.</CardDescription></CardHeader><CardContent><SignOutControl /></CardContent></Card>
  </main>;
}
