import Link from "next/link";
import { Car, ChevronRight, CircleHelp, FileWarning, House, ShieldCheck, UserRound } from "lucide-react";
import { requireActiveMembership } from "@/lib/auth/dal";
import { BackLink } from "@/components/back-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResidentSignOutControl } from "./sign-out-control";

const settings = [
  { title: "Personal details", description: "Name, contact email and verified phone.", href: "/app/resident/profile", icon: UserRound },
  { title: "Residence details", description: "Address, resident status and occupancy details.", href: "/app/resident/residence", icon: House },
  { title: "Vehicles", description: "Register and review household vehicles.", href: "/app/resident/vehicles", icon: Car },
  { title: "Security reports", description: "Send a private concern to organization administrators.", href: "/app/resident/reports", icon: FileWarning },
] as const;

export default async function ResidentSettingsPage() {
  await requireActiveMembership(["host"]);
  return <main className="content-shell"><BackLink className="mb-5" href="/app/resident" label="Back to resident home" /><section className="card"><p className="eyebrow">Resident account</p><h1 className="title">Settings</h1><p className="copy">Manage your household information, support and device session.</p></section><section className="mt-6 grid gap-4 sm:grid-cols-2">{settings.map((item) => <Card className="border-white/90 bg-white/70 py-0 shadow-lg ring-black/5 backdrop-blur-xl" key={item.title}><CardHeader className="border-b border-black/5 py-4"><div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><item.icon className="size-5" /></span><div><CardTitle>{item.title}</CardTitle><CardDescription className="mt-1">{item.description}</CardDescription></div></div></CardHeader><CardContent className="py-3"><Link className="flex items-center justify-between text-sm font-semibold text-emerald-800" href={item.href}>Open settings <ChevronRight className="size-4" /></Link></CardContent></Card>)}</section><section className="mt-6 grid gap-4 sm:grid-cols-2"><Card className="border-white/90 bg-white/70 shadow-lg ring-black/5 backdrop-blur-xl"><CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="size-5 text-emerald-700" />Privacy and access</CardTitle><CardDescription>Your pass is personal. Gate movements are visible only to authorized Security and administrators.</CardDescription></CardHeader></Card><Card className="border-white/90 bg-white/70 shadow-lg ring-black/5 backdrop-blur-xl"><CardHeader><CardTitle className="flex items-center gap-2"><CircleHelp className="size-5 text-emerald-700" />Help</CardTitle><CardDescription>Contact your organization administrator when your address, approval or access status is incorrect.</CardDescription></CardHeader></Card></section><Card className="mt-6 border-red-200/70 bg-white/70 shadow-lg ring-black/5 backdrop-blur-xl"><CardHeader><CardTitle>Device session</CardTitle><CardDescription>Sign out before another person uses this device.</CardDescription></CardHeader><CardContent><ResidentSignOutControl /></CardContent></Card></main>;
}
