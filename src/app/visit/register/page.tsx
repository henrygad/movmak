import { VisitorPassRegistrationForm } from "./visitor-pass-registration-form";
import { previewVisitorInvitation } from "@/lib/visits/invitation-preview";
import type { Metadata } from "next";
import { readSavedVisitQr } from "@/lib/visits/saved-visit";
import { randomUUID } from "node:crypto";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { ActionToastBridge } from "@/components/action-toast-bridge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function VisitorRegistrationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  let saved: Awaited<ReturnType<typeof readSavedVisitQr>> = null;
  let savedUnavailable = false;
  try {
    saved = await readSavedVisitQr(token);
  } catch {
    savedUnavailable = true;
  }
  if (saved) return <main className="page-shell"><ActionToastBridge /><div className="w-full max-w-xl"><VisitorPassRegistrationForm token={token} initialState={{ error: null, visitReference: saved.visitReference, qrDataUrl: saved.qrDataUrl, organization: saved.organization }} /></div></main>;
  if (savedUnavailable) return <main className="page-shell"><div className="w-full max-w-xl"><UnavailableCard title="Could not check this visit" message="Your saved pass could not be checked right now. Please try again shortly." retry /></div></main>;
  const preview = await previewVisitorInvitation(token);
  return <main className="page-shell"><div className="w-full max-w-xl">
    <ActionToastBridge />
    {preview.kind === "valid" ? <VisitorPassRegistrationForm token={token} idempotencyKey={randomUUID()} purpose={preview.purpose} maxCompanionCount={preview.maxCompanionCount} invitation={{ name: preview.organizationName, logoUrl: preview.logoUrl, hostName: preview.hostName }} /> : <UnavailableCard title={preview.kind === "invalid" ? "Invitation unavailable" : "Could not check this invitation"} message={preview.kind === "invalid" ? "This link is missing, expired, used, or revoked. Ask your resident for a new link." : "Please try again shortly. If the problem continues, ask your resident for a new link."} retry={preview.kind === "unavailable"} />}
  </div></main>;
}

function UnavailableCard({ title, message, retry = false }: { title: string; message: string; retry?: boolean }) {
  return <Card className="border-white/90 bg-white/80 text-center shadow-[0_24px_80px_rgba(25,38,29,0.13)] ring-black/5 backdrop-blur-2xl"><CardContent className="py-8"><span className="mx-auto grid size-12 place-items-center rounded-full bg-amber-100 text-amber-800"><AlertTriangle className="size-6" /></span><p className="eyebrow mt-5">Visitor invitation</p><h1 className="title">{title}</h1><p className="copy mx-auto">{message}</p>{retry ? <Button asChild className="mt-6 h-11 rounded-xl bg-emerald-700 px-5 font-bold text-white hover:bg-emerald-800"><a href=""><RefreshCw />Try again</a></Button> : null}</CardContent></Card>;
}
