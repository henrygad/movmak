"use client";

export default function VisitorRegistrationError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="page-shell"><section className="card w-full max-w-lg text-center"><p className="eyebrow">Visitor registration</p><h1 className="title">This invitation could not be checked</h1><p className="copy mx-auto">Your information was not submitted. Check your connection and try once more, or ask the resident for a new invitation.</p><button className="button-primary mt-6" type="button" onClick={reset}>Try again</button></section></main>;
}
