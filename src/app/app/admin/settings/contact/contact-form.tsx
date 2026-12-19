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
  return <form action={action} className="admin-settings-form mt-6 max-w-4xl space-y-5">
    <Card>
      <CardHeader className="border-b border-stone-200">
        <CardTitle>Public contact details</CardTitle>
        <CardDescription>These details are for organization communication. They do not change how you sign in.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 pt-5 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="contactEmail"><Mail aria-hidden="true" className="mr-2 inline size-4 text-emerald-800" />Contact email</Label><Input id="contactEmail" name="contactEmail" type="email" defaultValue={email ?? ""} maxLength={320} placeholder="admin@example.com" autoComplete="email" /></div>
        <div className="space-y-2"><Label htmlFor="contactPhone"><Phone aria-hidden="true" className="mr-2 inline size-4 text-emerald-800" />Contact phone <span className="font-normal text-stone-500">(optional)</span></Label><Input id="contactPhone" name="contactPhone" type="tel" defaultValue={phone ?? ""} placeholder="0803 123 4567" autoComplete="tel" /></div>
      </CardContent>
    </Card>
    {state.error ? <Alert data-action-toast="error" data-toast-message={state.error} variant="destructive" className="border-red-200 bg-red-50 text-red-900"><AlertCircle /><AlertTitle>Not saved</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert> : null}
    {state.message ? <Alert data-action-toast="success" data-toast-message={state.message} className="border-emerald-200 bg-emerald-50 text-emerald-900"><CheckCircle2 /><AlertTitle>Changes saved</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert> : null}
    <div className="flex justify-end"><Button className="h-11 rounded-xl" disabled={pending} type="submit">{pending ? <><LoaderCircle className="animate-spin" />Saving...</> : <><Save />Save contact details</>}</Button></div>
  </form>;
}
