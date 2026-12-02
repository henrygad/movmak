"use client";

export default function FamilyInvitationError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="page-shell"><section className="card w-full max-w-lg text-center"><p className="eyebrow">Family invitation</p><h1 className="title">This invitation could not be loaded</h1><p className="copy mx-auto">No household access was created. Try again or ask the primary resident for a new private link.</p><button className="button-primary mt-6" type="button" onClick={reset}>Try again</button></section></main>;
}
