"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, Mail, Phone, Save } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateAdministratorContact } from "../actions";

export function AdministratorContactForm({ email, phone }: { email: string | null; phone: string | null }) {
  const [state, action, pending] = useActionState(updateAdministratorContact, { error: null, message: null });
  return <form action={action} className="mt-6 space-y-5"><Card className="border-white/15 bg-white/[0.055] text-white ring-white/10 backdrop-blur-xl"><CardHeader className="border-b border-white/10"><CardTitle>Public contact details</CardTitle><CardDescription className="text-emerald-50/65">These details are for organization communication. They do not change how you sign in.</CardDescription></CardHeader><CardContent className="grid gap-5 pt-2 sm:grid-cols-2"><div className="space-y-2"><Label className="text-emerald-50" htmlFor="contactEmail"><Mail className="mr-2 inline size-4 text-emerald-300" />Contact email</Label><Input className="h-11 border-white/20 bg-black/15 text-white placeholder:text-emerald-50/35" id="contactEmail" name="contactEmail" type="email" defaultValue={email ?? ""} maxLength={320} placeholder="admin@example.com" autoComplete="email" /></div><div className="space-y-2"><Label className="text-emerald-50" htmlFor="contactPhone"><Phone className="mr-2 inline size-4 text-emerald-300" />Contact phone (optional)</Label><Input className="h-11 border-white/20 bg-black/15 text-white placeholder:text-emerald-50/35" id="contactPhone" name="contactPhone" type="tel" defaultValue={phone ?? ""} placeholder="0803 123 4567" autoComplete="tel" /></div></CardContent></Card>{state.error ? <Alert data-action-toast="error" data-toast-message={state.error} variant="destructive" className="border-red-300/35 bg-red-950/35 text-red-100"><AlertCircle /><AlertTitle>Not saved</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert> : null}{state.message ? <Alert data-action-toast="success" data-toast-message={state.message} className="border-emerald-300/35 bg-emerald-950/35 text-emerald-100"><CheckCircle2 /><AlertTitle>Changes saved</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert> : null}<div className="flex justify-end"><Button className="h-11 rounded-xl bg-emerald-300 px-5 font-bold text-emerald-950 hover:bg-emerald-200" disabled={pending} type="submit">{pending ? <><LoaderCircle className="animate-spin" />Saving...</> : <><Save />Save contact details</>}</Button></div></form>;
}
