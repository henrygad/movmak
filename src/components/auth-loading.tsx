import { Skeleton } from "@/components/ui/skeleton";

export function AuthLoading() {
  return <main className="min-h-screen bg-stone-100 px-4 py-5 sm:px-6 sm:py-8 lg:grid lg:place-items-center lg:px-10" aria-busy="true" aria-live="polite">
    <span className="sr-only">Loading secure authentication.</span>
    <section className="mx-auto grid min-h-[690px] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/45 shadow-[0_32px_100px_-45px_rgba(15,23,42,0.45)] lg:grid-cols-[1.02fr_0.98fr]">
      <div className="hidden bg-emerald-950 p-14 lg:flex lg:flex-col lg:justify-between"><Skeleton className="h-10 w-40 bg-white/15" /><div className="space-y-5"><Skeleton className="h-3 w-64 bg-white/15" /><Skeleton className="h-12 w-96 max-w-full bg-white/15" /><Skeleton className="h-12 w-80 max-w-full bg-white/15" />{[0, 1, 2].map((item) => <Skeleton className="h-12 w-full rounded-2xl bg-white/10" key={item} />)}</div><Skeleton className="h-3 w-28 bg-white/10" /></div>
      <div className="flex items-center justify-center p-3 sm:p-8 lg:p-14"><div className="w-full max-w-md rounded-3xl border border-white bg-white/80 p-6 shadow-xl sm:p-8"><div className="flex justify-between"><Skeleton className="h-10 w-44 rounded-xl" /><Skeleton className="size-9 rounded-xl lg:hidden" /></div><div className="mt-8 space-y-3"><Skeleton className="h-3 w-28" /><Skeleton className="h-9 w-64 max-w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div><div className="mt-8 space-y-5"><Skeleton className="h-12 w-full rounded-xl" /><Skeleton className="h-4 w-24" /><Skeleton className="h-12 w-full rounded-xl" /><Skeleton className="h-12 w-full rounded-xl" /></div></div></div>
    </section>
  </main>;
}
