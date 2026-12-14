import Link from "next/link";
import { Bell, Car, ChevronRight, MapPinCheck } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export default async function SecurityNotificationsPage() {
  const context = await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [{ data: locationData, error: locationError }, { data: vehicles, error: vehicleError }] = await Promise.all([
    supabase.rpc("list_pending_host_location_verifications"),
    supabase.rpc("list_resident_vehicle_inventory", { p_status: "pending" }),
  ]);
  if (locationError || vehicleError) throw new Error("Unable to load Security notifications.");

  const locations = (locationData ?? []).filter((item) => !item.location_verified_at);
  const count = locations.length + (vehicles?.length ?? 0);
  const formatTime = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: context.organization.timezone }).format(new Date(value));

  return <main className="content-shell">
    <BackLink className="mb-5" href="/app/security" label="Back to gate desk" />
    <section className="card">
      <div className="flex items-start justify-between gap-4"><div><p className="eyebrow">Attention centre</p><h1 className="title">Notifications</h1><p className="copy">Current verification work that needs Security attention.</p></div><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Bell className="size-6" /></span></div>
    </section>

    {!count ? <Card className="mt-6 border-white/90 bg-white/70 text-center shadow-xl ring-black/5 backdrop-blur-xl"><CardContent className="py-10"><span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Bell className="size-5" /></span><h2 className="mt-4 text-lg font-bold">You are all caught up</h2><p className="mt-2 text-sm text-muted-foreground">New resident and vehicle checks will appear here.</p></CardContent></Card> : null}

    {locations.length ? <section className="mt-6"><div className="mb-3 flex items-center justify-between"><h2 className="section-heading">Resident checks</h2><span className="status-badge status-expected">{locations.length}</span></div><div className="grid gap-3">{locations.map((item) => <Card className="border-white/90 bg-white/70 py-0 shadow-lg ring-black/5 backdrop-blur-xl" key={`${item.verification_target_type}:${item.verification_target_id}`}><CardHeader className="border-b border-black/5 py-4"><div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><MapPinCheck className="size-5" /></span><div className="min-w-0"><CardTitle>{item.full_name ?? "Resident applicant"}</CardTitle><CardDescription className="mt-1">{item.address ?? "Address not provided"} · Requested {formatTime(item.requested_at)}</CardDescription></div></div></CardHeader><CardContent className="py-3"><Link className="flex items-center justify-between text-sm font-semibold text-emerald-800" href="/app/security/locations">Review resident <ChevronRight className="size-4" /></Link></CardContent></Card>)}</div></section> : null}

    {vehicles?.length ? <section className="mt-6"><div className="mb-3 flex items-center justify-between"><h2 className="section-heading">Vehicle checks</h2><span className="status-badge status-expected">{vehicles.length}</span></div><div className="grid gap-3">{vehicles.map((vehicle) => <Card className="border-white/90 bg-white/70 py-0 shadow-lg ring-black/5 backdrop-blur-xl" key={vehicle.vehicle_id}><CardHeader className="border-b border-black/5 py-4"><div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Car className="size-5" /></span><div><CardTitle>{vehicle.plate_display}</CardTitle><CardDescription className="mt-1">{vehicle.color} {vehicle.make} {vehicle.model} · {vehicle.resident_name}</CardDescription></div></div></CardHeader><CardContent className="py-3"><Link className="flex items-center justify-between text-sm font-semibold text-emerald-800" href="/app/security/vehicles">Review vehicle <ChevronRight className="size-4" /></Link></CardContent></Card>)}</div></section> : null}
  </main>;
}
