"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VISIT_PURPOSES } from "@/lib/visits/validation";
import { updatePolicies } from "./actions";

export function PolicyForm({ policy }: { policy: { organization_timezone: string; emergency_contact_name: string | null; emergency_contact_phone: string | null; gate_instructions: string | null; max_visitor_companions: number; allowed_visitor_purposes: string[]; visitor_data_retention_days: number } }) {
  const [state, action, pending] = useActionState(updatePolicies, { error: null, message: null });
  return <form action={action} className="admin-settings-form mt-6 space-y-5">
    <div className="grid gap-5 xl:grid-cols-2">
      <Card><CardHeader className="border-b border-stone-200"><CardTitle>Gate operations</CardTitle><CardDescription>Set local time, emergency contacts and useful instructions for Security.</CardDescription></CardHeader><CardContent className="grid gap-4 pt-5">
        <Field label="Organization timezone" id="timezone"><select className="field mt-0" id="timezone" name="timezone" defaultValue={policy.organization_timezone}><option value="Africa/Lagos">Africa/Lagos (WAT)</option><option value="Africa/Accra">Africa/Accra (GMT)</option><option value="Africa/Nairobi">Africa/Nairobi (EAT)</option><option value="UTC">UTC</option></select></Field>
        <Field label="Emergency contact name" id="emergencyName"><Input id="emergencyName" name="emergencyName" defaultValue={policy.emergency_contact_name ?? ""} maxLength={120} /></Field>
        <Field label="Emergency contact phone" id="emergencyPhone"><Input id="emergencyPhone" name="emergencyPhone" defaultValue={policy.emergency_contact_phone ?? ""} type="tel" /></Field>
        <Field label="Gate operating instructions" id="gateInstructions"><textarea className="field mt-0 min-h-28" id="gateInstructions" name="gateInstructions" defaultValue={policy.gate_instructions ?? ""} maxLength={1000} /></Field>
      </CardContent></Card>
      <Card><CardHeader className="border-b border-stone-200"><CardTitle>Visitor rules</CardTitle><CardDescription>These limits apply when visitor passes and invitations are created.</CardDescription></CardHeader><CardContent className="grid gap-5 pt-5">
        <Field label="Maximum companions" id="maxCompanions"><Input id="maxCompanions" name="maxCompanions" type="number" min={0} max={99} defaultValue={policy.max_visitor_companions} required /></Field>
        <Field label="Visitor data retention target (days)" id="retentionDays"><Input id="retentionDays" name="retentionDays" type="number" min={30} max={2555} defaultValue={policy.visitor_data_retention_days} required /><p className="mt-2 text-xs text-slate-600">This records the approved target. Movmak does not silently delete audit or visit history.</p></Field>
        <fieldset><legend className="text-sm font-semibold text-slate-800">Allowed visit purposes</legend><div className="mt-3 grid gap-2 sm:grid-cols-2">{VISIT_PURPOSES.map((purpose) => <label className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white/70 p-3 text-sm" key={purpose}><input type="checkbox" name="purposes" value={purpose} defaultChecked={policy.allowed_visitor_purposes.includes(purpose)} />{purpose}</label>)}</div></fieldset>
      </CardContent></Card>
    </div>
    {state.error ? <Alert data-action-toast="error" data-toast-message={state.error} variant="destructive" className="border-red-200 bg-red-50 text-red-900"><AlertCircle /><AlertTitle>Policies not saved</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert> : null}
    {state.message ? <Alert data-action-toast="success" data-toast-message={state.message} className="border-emerald-200 bg-emerald-50 text-emerald-900"><CheckCircle2 /><AlertTitle>Policies saved</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert> : null}
    <div className="flex justify-end"><Button className="h-11 rounded-xl" disabled={pending}><Save />{pending ? "Saving..." : "Save policies"}</Button></div>
  </form>;
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) { return <div className="space-y-2"><Label className="text-emerald-50" htmlFor={id}>{label}</Label>{children}</div>; }
