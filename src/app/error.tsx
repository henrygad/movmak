"use client";
import { useEffect } from "react";
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Movmak route error", { message: error.message, digest: error.digest }); }, [error]);
  return <main className="page-shell"><section className="card w-full max-w-lg text-center"><p className="eyebrow">Something went wrong</p><h1 className="title">This page could not be loaded</h1><p className="copy mx-auto">Your action may not have completed. Try again before repeating any gate or account operation.</p><button className="button-primary mt-6" onClick={reset}>Try again</button></section></main>;
}
